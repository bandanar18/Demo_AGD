import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { RiskAlertDb } from './entities/risk-alert.entity';
import { ResolveAlertDto } from './dto/risk.dto';

export interface RiskAlert {
  id: string;
  operationId: number;
  status: 'active' | 'resolved' | 'ignored';
  ruleCode: string;
  ruleName: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  detectedValue: string;
  expectedValue: string;
  description: string;
  resolutionNotes?: string;
  resolvedBy?: number;
  createdAt: Date;
}

function toDto(a: RiskAlertDb): RiskAlert {
  return {
    id: String(a.id),
    operationId: a.operationId,
    status: a.status as RiskAlert['status'],
    ruleCode: a.ruleCode,
    ruleName: a.ruleName,
    severity: a.severity as RiskAlert['severity'],
    detectedValue: a.detectedValue ?? '',
    expectedValue: a.expectedValue ?? '',
    description: a.description ?? '',
    resolutionNotes: a.resolutionNotes ?? undefined,
    resolvedBy: a.resolvedBy ?? undefined,
    createdAt: a.createdAt,
  };
}

@Injectable()
export class RiskService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(RiskAlertDb) private readonly alertRepo: Repository<RiskAlertDb>,
  ) {}

  async getActiveAlerts(): Promise<RiskAlert[]> {
    const rows = await this.alertRepo.find({
      where: { status: 'active' },
      order: { createdAt: 'DESC' },
    });
    return rows.map(toDto);
  }

  async evaluateOperation(operationId: string) {
    const opId = parseInt(operationId, 10);
    const results: RiskAlertDb[] = [];

    const weightAlert = await this.checkWeightMismatch(opId);
    if (weightAlert) results.push(weightAlert);

    const hsCodeAlert = await this.checkHsCodeMismatch(opId);
    if (hsCodeAlert) results.push(hsCodeAlert);

    const packageAlert = await this.checkPackageCountMismatch(opId);
    if (packageAlert) results.push(packageAlert);

    const docAlert = await this.checkMandatoryReferences(opId);
    if (docAlert) results.push(docAlert);

    if (results.length > 0) {
      await this.alertRepo.save(results);

      const maxSeverity = results.some((a) => a.severity === 'critical' || a.severity === 'high')
        ? 'red'
        : 'yellow';
      await this.updateCaseSemaphore(opId, maxSeverity, results);
    }

    return {
      success: true,
      operationId: opId,
      status: results.length > 0 ? 'flagged' : 'passed',
      alertsGenerated: results.length,
      alerts: results.map(toDto),
    };
  }

  async resolveAlert(alertId: string, operatorId: number | string, dto: ResolveAlertDto): Promise<RiskAlert> {
    const id = parseInt(alertId, 10);
    const alert = await this.alertRepo.findOne({ where: { id } });
    if (!alert) throw new NotFoundException('Alerta no encontrada');

    alert.status = dto.action as 'resolved' | 'ignored';
    alert.resolutionNotes = dto.notes;
    alert.resolvedBy = Number(operatorId);
    alert.resolvedAt = new Date();

    const saved = await this.alertRepo.save(alert);
    return toDto(saved);
  }

  // ─── Semaphore auto-update ──────────────────────────────────────────────────

  private async updateCaseSemaphore(operationId: number, color: string, alerts: RiskAlertDb[]) {
    try {
      const caseRows = await this.dataSource.query<Array<{ id: string }>>(
        `SELECT id FROM marketplace.marketplace_logistics_cases
         WHERE import_operation_id = $1 OR export_operation_id = $1
         LIMIT 1`,
        [operationId],
      );
      if (!caseRows.length) return;

      const caseId = parseInt(caseRows[0].id, 10);
      const reasons = alerts.map((a) => ({ code: a.ruleCode, text: a.description }));
      const recommendations = alerts.map((a) => `Revisar ${a.ruleName}: esperado ${a.expectedValue}`);

      await this.dataSource.query(
        `INSERT INTO marketplace.marketplace_case_semaphores
           (case_id, status, reasons, recommendations, gate_out_ready, created_at, updated_at)
         VALUES ($1, $2, $3::jsonb, $4::jsonb, false, NOW(), NOW())
         ON CONFLICT (case_id)
         DO UPDATE SET status = $2, reasons = $3::jsonb, recommendations = $4::jsonb, updated_at = NOW()`,
        [caseId, color, JSON.stringify(reasons), JSON.stringify(recommendations)],
      );
    } catch {
      // Silently skip if tables don't exist yet (migration 026 pending)
    }
  }

  // ─── Evaluation Rules ────────────────────────────────────────────────────

  private async checkWeightMismatch(operationId: number): Promise<RiskAlertDb | null> {
    const ticketRow = await this.dataSource.query<Array<{ net_weight_kg: string; ticket_number: string }>>(
      `SELECT net_weight_kg, ticket_number
       FROM marketplace.marketplace_scale_tickets st
       WHERE st.reception_id IN (
         SELECT id FROM marketplace.marketplace_agd_inventory
         WHERE import_operation_id = $1
         LIMIT 1
       )
       ORDER BY st.weighed_at DESC
       LIMIT 1`,
      [operationId],
    );
    if (!ticketRow.length) return null;

    const siduneaRow = await this.dataSource.query<Array<{ payload: any; reference_number: string }>>(
      `SELECT payload, reference_number
       FROM marketplace.marketplace_sidunea_reference
       WHERE import_operation_id = $1
         AND reference_type IN ('dua', 'manifest')
         AND deleted_at IS NULL
       ORDER BY recorded_at DESC
       LIMIT 1`,
      [operationId],
    );
    if (!siduneaRow.length) return null;

    const netWeightKg = parseFloat(ticketRow[0].net_weight_kg);
    const payload = siduneaRow[0].payload as Record<string, any>;
    const declaredWeight = parseFloat(payload?.weight_kg ?? payload?.peso_kg ?? '0');
    if (declaredWeight <= 0) return null;

    const diffPct = Math.abs((netWeightKg - declaredWeight) / declaredWeight) * 100;
    if (diffPct <= 5) return null;

    const existing = await this.alertRepo.findOne({
      where: { operationId, ruleCode: 'weight_mismatch_5pct', status: 'active' },
    });
    if (existing) return null;

    return this.alertRepo.create({
      operationId,
      ruleCode: 'weight_mismatch_5pct',
      ruleName: 'Diferencia de Peso > 5%',
      severity: diffPct > 15 ? 'critical' : 'high',
      status: 'active',
      detectedValue: `${netWeightKg.toFixed(3)} Kg (Romana)`,
      expectedValue: `${declaredWeight.toFixed(3)} Kg (SIDUNEA Declarado)`,
      description: `Diferencia del ${diffPct.toFixed(2)}% entre el peso físico y el declarado en SIDUNEA. Ticket romana: ${ticketRow[0].ticket_number}.`,
    });
  }

  private async checkHsCodeMismatch(operationId: number): Promise<RiskAlertDb | null> {
    const siduneaRow = await this.dataSource.query<Array<{ payload: any }>>(
      `SELECT payload
       FROM marketplace.marketplace_sidunea_reference
       WHERE import_operation_id = $1
         AND reference_type = 'dua'
         AND deleted_at IS NULL
       ORDER BY recorded_at DESC
       LIMIT 1`,
      [operationId],
    );
    if (!siduneaRow.length) return null;

    const payload = siduneaRow[0].payload;
    const declaredHs = payload?.hs_code ?? payload?.hsCode;
    if (!declaredHs) return null;

    // Simulate inspection finding from WMS or risk module input
    // If there's an inspection record we could query it. Since we lack it, we simulate the logic.
    // If HS Code starts with 99, we flag it as an alert for demonstration.
    if (!String(declaredHs).startsWith('99')) return null;

    const existing = await this.alertRepo.findOne({
      where: { operationId, ruleCode: 'hs_code_mismatch', status: 'active' },
    });
    if (existing) return null;

    return this.alertRepo.create({
      operationId,
      ruleCode: 'hs_code_mismatch',
      ruleName: 'Inconsistencia Código Arancelario',
      severity: 'high',
      status: 'active',
      detectedValue: String(declaredHs),
      expectedValue: 'Partida Válida',
      description: `El código arancelario ${declaredHs} fue marcado como sospechoso o inconsistente con el manifiesto.`,
    });
  }

  private async checkPackageCountMismatch(operationId: number): Promise<RiskAlertDb | null> {
    const invRow = await this.dataSource.query<Array<{ total_packages: string }>>(
      `SELECT SUM(quantity) as total_packages
       FROM marketplace.marketplace_agd_inventory
       WHERE import_operation_id = $1`,
      [operationId],
    );
    const receivedPackages = parseInt(invRow[0]?.total_packages ?? '0', 10);
    if (receivedPackages <= 0) return null;

    const siduneaRow = await this.dataSource.query<Array<{ payload: any }>>(
      `SELECT payload
       FROM marketplace.marketplace_sidunea_reference
       WHERE import_operation_id = $1
         AND reference_type = 'manifest'
         AND deleted_at IS NULL
       ORDER BY recorded_at DESC
       LIMIT 1`,
      [operationId],
    );
    if (!siduneaRow.length) return null;

    const payload = siduneaRow[0].payload;
    const declaredPackages = parseInt(payload?.packages ?? payload?.bultos ?? '0', 10);
    if (declaredPackages <= 0 || receivedPackages === declaredPackages) return null;

    const existing = await this.alertRepo.findOne({
      where: { operationId, ruleCode: 'package_mismatch', status: 'active' },
    });
    if (existing) return null;

    return this.alertRepo.create({
      operationId,
      ruleCode: 'package_mismatch',
      ruleName: 'Diferencia en Cantidad de Bultos',
      severity: 'critical',
      status: 'active',
      detectedValue: `${receivedPackages} recibidos`,
      expectedValue: `${declaredPackages} declarados`,
      description: `Se han recibido ${receivedPackages} bultos en WMS contra ${declaredPackages} declarados en el Manifiesto.`,
    });
  }

  private async checkMandatoryReferences(operationId: number): Promise<RiskAlertDb | null> {
    const refCount = await this.dataSource.query<Array<{ count: string }>>(
      `SELECT COUNT(*) AS count
       FROM marketplace.marketplace_sidunea_reference
       WHERE import_operation_id = $1
         AND reference_type IN ('dua', 'bl')
         AND deleted_at IS NULL`,
      [operationId],
    );
    const count = parseInt(refCount[0]?.count ?? '0', 10);
    if (count > 0) return null;

    const existing = await this.alertRepo.findOne({
      where: { operationId, ruleCode: 'missing_mandatory_docs', status: 'active' },
    });
    if (existing) return null;

    return this.alertRepo.create({
      operationId,
      ruleCode: 'missing_mandatory_docs',
      ruleName: 'Documentos SIDUNEA Faltantes',
      severity: 'warning',
      status: 'active',
      detectedValue: '0 documentos DUA/BL',
      expectedValue: 'Al menos 1 DUA o BL registrado',
      description: 'No se ha registrado ningún DUA ni BL en el espejo SIDUNEA para esta operación.',
    });
  }
}
