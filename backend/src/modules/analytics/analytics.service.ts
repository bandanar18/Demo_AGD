import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ImportOperation } from '../operations/entities/import-operation.entity';
import { InvoiceReference } from '../billing/entities/invoice-reference.entity';
import { AgdInventory } from '../wms/entities/agd-inventory.entity';
import { RiskAlertDb } from '../risk/entities/risk-alert.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(ImportOperation) private readonly operationRepo: Repository<ImportOperation>,
    @InjectRepository(InvoiceReference) private readonly invoiceRepo: Repository<InvoiceReference>,
    @InjectRepository(AgdInventory) private readonly inventoryRepo: Repository<AgdInventory>,
    @InjectRepository(RiskAlertDb) private readonly riskAlertRepo: Repository<RiskAlertDb>,
  ) {}

  async getGlobalDashboardMetrics(partnerId: string) {
    const activeOperations = await this.operationRepo.count({ where: { active: true } });

    const { totalDebt } = await this.invoiceRepo
      .createQueryBuilder('inv')
      .select('SUM(inv.amount_residual)', 'totalDebt')
      .where('inv.status = :status', { status: 'posted' })
      .getRawOne();

    const containersInYard = await this.inventoryRepo.count({
      where: { itemType: 'container', status: 'stored' },
    });

    const pendingAlerts = await this.riskAlertRepo.count({ where: { status: 'active' } });

    const rawDist = await this.operationRepo
      .createQueryBuilder('op')
      .select('op.status', 'status')
      .addSelect('COUNT(op.id)', 'count')
      .where('op.active = true')
      .groupBy('op.status')
      .getRawMany();

    const operationsDistribution = rawDist.reduce((acc, curr) => {
      acc[curr.status || 'unknown'] = parseInt(curr.count, 10);
      return acc;
    }, {} as Record<string, number>);

    const activityTimeline = await this.getActivityTimeline();

    return {
      kpis: {
        activeOperations,
        pendingAlerts,
        totalDebt: parseFloat(totalDebt || '0'),
        currency: 'USD',
        containersInYard,
      },
      activityTimeline,
      operationsDistribution,
    };
  }

  private async getActivityTimeline() {
    try {
      const rows = await this.dataSource.query<Array<{
        id: string;
        title: string;
        event_type: string;
        module: string | null;
        occurred_at: Date;
      }>>(
        `SELECT id, title, event_type, module, occurred_at
         FROM marketplace.marketplace_case_timeline_events
         ORDER BY occurred_at DESC
         LIMIT 10`,
      );
      return rows.map((r) => ({
        id: String(r.id),
        date: r.occurred_at,
        text: r.title,
        type: r.module ?? r.event_type ?? 'general',
      }));
    } catch {
      return [];
    }
  }

  async getAuditLogs(search?: string, limit = 50) {
    try {
      let sql = `
        SELECT
          al.id,
          al.event_type    AS "eventType",
          al.entity_schema AS "entitySchema",
          al.entity_table  AS "entityTable",
          al.entity_id     AS "entityId",
          al.actor_user_id AS "actorUserId",
          u.login          AS "actorLogin",
          al.occurred_at   AS "occurredAt",
          al.ip_address    AS "ipAddress"
        FROM marketplace.marketplace_audit_log al
        LEFT JOIN odoo_ref.res_users u ON u.id = al.actor_user_id::int
      `;
      const params: any[] = [];
      if (search) {
        sql += ` WHERE al.event_type ILIKE $1 OR al.entity_table ILIKE $1 OR u.login ILIKE $1`;
        params.push(`%${search}%`);
      }
      sql += ` ORDER BY al.occurred_at DESC LIMIT ${limit}`;
      return await this.dataSource.query(sql, params);
    } catch {
      return [];
    }
  }
}
