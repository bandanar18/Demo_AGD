import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { LogisticsCase } from './entities/logistics-case.entity';
import { ImportOperation } from './entities/import-operation.entity';
import { ExportOperation } from './entities/export-operation.entity';
import { CaseTimelineEvent } from './entities/case-timeline-event.entity';
import { CaseSemaphore } from './entities/case-semaphore.entity';
import { SoftLock } from './entities/soft-lock.entity';
import { DocumentChecklist } from './entities/document-checklist.entity';
import { ReceptionAct } from './entities/reception-act.entity';
import { DiscrepancyMatrix } from './entities/discrepancy-matrix.entity';
import { DiscrepancyItem } from './entities/discrepancy-item.entity';
import { ValidateDocumentDto } from './dto/operations.dto';
import { CustomsDocument } from './entities/customs-document.entity';

@Injectable()
export class OperationsService {
  constructor(
    @InjectRepository(LogisticsCase) private readonly caseRepo: Repository<LogisticsCase>,
    @InjectRepository(ImportOperation) private readonly importRepo: Repository<ImportOperation>,
    @InjectRepository(ExportOperation) private readonly exportRepo: Repository<ExportOperation>,
    @InjectRepository(CaseTimelineEvent) private readonly timelineRepo: Repository<CaseTimelineEvent>,
    @InjectRepository(CaseSemaphore) private readonly semaphoreRepo: Repository<CaseSemaphore>,
    @InjectRepository(SoftLock) private readonly lockRepo: Repository<SoftLock>,
    @InjectRepository(DocumentChecklist) private readonly checklistRepo: Repository<DocumentChecklist>,
    @InjectRepository(ReceptionAct) private readonly receptionRepo: Repository<ReceptionAct>,
    @InjectRepository(DiscrepancyMatrix) private readonly discrepancyRepo: Repository<DiscrepancyMatrix>,
    @InjectRepository(DiscrepancyItem) private readonly discrepancyItemRepo: Repository<DiscrepancyItem>,
    @InjectRepository(CustomsDocument) private readonly customsDocRepo: Repository<CustomsDocument>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  /** Roles operativos (AGD, aduana, almacén, riesgos, admin) ven todos los expedientes;
   *  el cliente solo ve los suyos. */
  private isStaff(roles: string[] = []): boolean {
    const normalized = roles.map((role) => role.toLowerCase());
    const clientRoles = ['public.client', 'public.registered_unverified', 'client', 'cliente', 'customer', 'importador', 'exportador'];
    const staffRoles = [
      'superadmin', 'admin_funcional', 'admin', 'backoffice', 'provider', 'proveedor',
      'operator', 'operador', 'operations', 'customs_agent', 'agente_aduanal',
      'warehouse', 'wms', 'almacen', 'driver', 'dispatcher', 'transportista',
      'container_yard', 'yard', 'patio', 'patio_contenedores', 'container_operator', 'yard_operator',
      'port_operator', 'operador_portuario', 'financial', 'risk', 'compliance', 'auditor',
    ];

    if (normalized.some((role) => staffRoles.includes(role))) return true;
    return normalized.some((role) => !clientRoles.includes(role));
  }

  async getClientCases(user: { partner_id: number | string; roles?: string[] }) {
    const where = this.isStaff(user.roles)
      ? { active: true }
      : { clientPartnerId: Number(user.partner_id), active: true };
    return this.caseRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async getCaseById(id: number, user?: { partner_id: number | string; roles?: string[] }) {
    const logisticsCase = await this.caseRepo.findOne({ where: { id } });
    if (!logisticsCase) throw new NotFoundException('Expediente no encontrado');
    if (user && !this.isStaff(user.roles) && logisticsCase.clientPartnerId !== Number(user.partner_id)) {
      throw new ForbiddenException('Sin acceso a este expediente');
    }

    const [timeline, semaphore, softLocks, checklist] = await Promise.all([
      this.timelineRepo.find({ where: { caseId: id }, order: { occurredAt: 'DESC' } }),
      this.semaphoreRepo.findOne({ where: { caseId: id } }),
      this.lockRepo.find({ where: { caseId: id, status: 'active' } }),
      this.checklistRepo.find({
        where: logisticsCase.importOperationId
          ? { importOperationId: logisticsCase.importOperationId }
          : { exportOperationId: logisticsCase.exportOperationId ?? undefined },
      }),
    ]);

    return { ...logisticsCase, timeline, semaphore, softLocks, checklist };
  }

  async getClientOperations(user: { partner_id: number | string; roles?: string[] }, type: 'import' | 'export') {
    const staff = this.isStaff(user.roles);
    const where = staff ? { active: true } : { clientPartnerId: Number(user.partner_id), active: true };
    if (type === 'import') {
      return this.importRepo.find({ where, order: { createdAt: 'DESC' } });
    }
    return this.exportRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async getOperationById(id: string, user?: { partner_id: number | string; roles?: string[] }) {
    const numId = parseInt(id, 10);
    const importOp = await this.importRepo.findOne({ where: { id: numId } });
    if (importOp) {
      if (user && !this.isStaff(user.roles) && importOp.clientPartnerId !== Number(user.partner_id)) {
        throw new ForbiddenException('Sin acceso a esta operación');
      }
      const checklist = await this.getChecklistWithAttachments('import', numId);
      return { ...importOp, type: 'import', checklist };
    }
    const exportOp = await this.exportRepo.findOne({ where: { id: numId } });
    if (exportOp) {
      if (user && !this.isStaff(user.roles) && exportOp.clientPartnerId !== Number(user.partner_id)) {
        throw new ForbiddenException('Sin acceso a esta operación');
      }
      const checklist = await this.getChecklistWithAttachments('export', numId);
      return { ...exportOp, type: 'export', checklist };
    }
    throw new NotFoundException('Operación no encontrada');
  }

  private async getChecklistWithAttachments(opType: 'import' | 'export', opId: number) {
    const col = opType === 'import' ? 'import_operation_id' : 'export_operation_id';
    try {
      const rows = await this.dataSource.query(
        `SELECT
           dc.id, dc.${col} AS "operationId",
           dc.document_type_code AS "documentTypeCode",
           dc.mandatory,
           dc.customs_document_id AS "customsDocumentId",
           dc.validation_state AS "validationState",
           dc.validated_by AS "validatedBy",
           dc.validated_at AS "validatedAt",
           dc.remarks,
           cd.status AS "documentStatus",
           ia.name AS "attachmentName",
           ia.url AS "attachmentUrl",
           ia.mimetype AS "attachmentMimetype"
         FROM marketplace.marketplace_document_checklist dc
         LEFT JOIN marketplace.marketplace_customs_document cd ON cd.id = dc.customs_document_id
         LEFT JOIN odoo_ref.ir_attachment ia ON ia.id = cd.attachment_id
         WHERE dc.${col} = $1`,
        [opId],
      );
      return rows;
    } catch {
      const key = opType === 'import' ? 'importOperationId' : 'exportOperationId';
      try {
        return await this.checklistRepo.find({ where: { [key]: opId } });
      } catch {
        return [];
      }
    }
  }

  async getReceptionActs(operationId: number, type: 'import' | 'export') {
    if (type === 'import') {
      return this.receptionRepo.find({ where: { importOperationId: operationId } });
    }
    return this.receptionRepo.find({ where: { exportOperationId: operationId } });
  }

  async uploadDocument(operationId: string, checklistId: string, file: any) {
    const itemId = parseInt(checklistId, 10);
    const item = await this.checklistRepo.findOne({ where: { id: itemId } });
    if (!item) throw new NotFoundException('Entrada de checklist no encontrada');

    const fileUrl = `/uploads/${file.filename}`;
    let attachmentId: number | null = null;
    let custDocId: number | null = item.customsDocumentId;

    try {
      const [att] = await this.dataSource.query(
        `INSERT INTO odoo_ref.ir_attachment
           (name, type, url, file_size, mimetype, res_model, res_id, active)
         VALUES ($1, 'url', $2, $3, $4, 'marketplace.document_checklist', $5, true)
         RETURNING id`,
        [file.originalname, fileUrl, file.size ?? 0, file.mimetype, itemId],
      );
      attachmentId = att.id;

      if (!custDocId) {
        const [doc] = await this.dataSource.query(
          `INSERT INTO marketplace.marketplace_customs_document
             (import_operation_id, export_operation_id, document_type, attachment_id, status, is_official)
           VALUES ($1, $2, $3, $4, 'uploaded', false)
           RETURNING id`,
          [item.importOperationId, item.exportOperationId, item.documentTypeCode ?? 'GENERAL', attachmentId],
        );
        custDocId = doc.id;
        await this.checklistRepo.update(itemId, { customsDocumentId: custDocId });
      } else {
        await this.dataSource.query(
          `UPDATE marketplace.marketplace_customs_document
           SET attachment_id = $1, status = 'uploaded', updated_at = NOW()
           WHERE id = $2`,
          [attachmentId, custDocId],
        );
      }

      await this.checklistRepo.update(itemId, { validationState: 'uploaded' });
    } catch (err: any) {
      throw new Error(`Error guardando archivo: ${err.message}`);
    }

    return {
      id: checklistId,
      status: 'uploaded',
      attachment: {
        name: file.originalname,
        url: fileUrl,
        mimetype: file.mimetype,
      },
    };
  }

  async validateDocument(operationId: string, documentId: string, validatorId: number, dto: ValidateDocumentDto) {
    const item = await this.checklistRepo.findOne({ where: { id: parseInt(documentId, 10) } });
    if (!item) throw new NotFoundException('Documento no encontrado');

    item.validationState = dto.action === 'approved' ? 'approved' : 'rejected';
    item.validatedBy = validatorId;
    item.validatedAt = new Date();
    item.remarks = dto.notes ?? null;
    await this.checklistRepo.save(item);
    return item;
  }

  async assignHsCode(operationId: string, hsCodeId: number) {
    const numId = parseInt(operationId, 10);
    const op = await this.importRepo.findOne({ where: { id: numId } });
    if (!op) throw new NotFoundException('Import Operation no encontrada');
    
    op.hsCodeId = hsCodeId;
    return this.importRepo.save(op);
  }

  // --- Discrepancy Matrix (SIDUNEA-AGD) ---
  
  async getDiscrepancyMatrices() {
    return this.discrepancyRepo.find({ order: { createdAt: 'DESC' } });
  }

  async getDiscrepancyMatrixById(id: number) {
    const matrix = await this.discrepancyRepo.findOne({ 
      where: { id },
      relations: ['items', 'operation'] 
    });
    if (!matrix) throw new NotFoundException('Matriz no encontrada');
    return matrix;
  }

  async createDiscrepancyMatrix(dto: any, userId: number) {
    const matrix = this.discrepancyRepo.create({
      ...dto,
      responsibleUserId: userId,
      matrixNumber: `CTL-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
    });
    return this.discrepancyRepo.save(matrix);
  }

  async updateDiscrepancyMatrixStatus(id: number, status: string) {
    const matrix = await this.getDiscrepancyMatrixById(id);
    matrix.status = status;
    return this.discrepancyRepo.save(matrix);
  }

  async addDiscrepancyItem(matrixId: number, dto: any) {
    const matrix = await this.getDiscrepancyMatrixById(matrixId);
    const item = this.discrepancyItemRepo.create({ ...dto, matrixId: matrix.id });
    return this.discrepancyItemRepo.save(item);
  }
}
