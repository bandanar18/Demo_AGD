import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateMasterDocumentDto, ReviewMasterDocumentDto } from './dto/master-document.dto';

@Injectable()
export class MasterDocumentsService {
  constructor(private readonly dataSource: DataSource) {}

  private isStaff(user: { roles?: string[] }) {
    return (user.roles ?? []).some((role) => /admin|superadmin|platform\.|customs\.|agd\.|tos\.|carrier\.|audit\.|finance\.|provider\./i.test(role));
  }

  private async ensureTable() {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.marketplace_master_document (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        owner_partner_id BIGINT NOT NULL,
        operation_id BIGINT,
        operation_type VARCHAR(32),
        quotation_id BIGINT,
        document_type VARCHAR(128) NOT NULL,
        document_number VARCHAR(128),
        title VARCHAR(255) NOT NULL,
        original_name VARCHAR(512),
        stored_path TEXT,
        mime_type VARCHAR(128),
        file_size INTEGER DEFAULT 0,
        status VARCHAR(32) NOT NULL DEFAULT 'uploaded',
        issued_at DATE,
        expires_at DATE,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_by BIGINT,
        approved_by BIGINT,
        approved_at TIMESTAMPTZ,
        rejection_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ
      )
    `);
  }

  private map(row: any) {
    const filename = row.stored_path ? String(row.stored_path).split(/[\\/]/).pop() : null;
    return {
      id: String(row.id),
      uuid: row.uuid,
      ownerPartnerId: String(row.owner_partner_id),
      operationId: row.operation_id != null ? String(row.operation_id) : null,
      operationType: row.operation_type,
      quotationId: row.quotation_id != null ? String(row.quotation_id) : null,
      documentType: row.document_type,
      documentNumber: row.document_number,
      title: row.title,
      originalName: row.original_name,
      url: filename ? `/uploads/master-documents/${filename}` : null,
      status: row.status,
      issuedAt: row.issued_at,
      expiresAt: row.expires_at,
      metadata: row.metadata ?? {},
      approvedBy: row.approved_by != null ? String(row.approved_by) : null,
      approvedAt: row.approved_at,
      rejectionReason: row.rejection_reason,
      createdAt: row.created_at,
    };
  }

  async list(user: any) {
    await this.ensureTable();
    const params: any[] = [];
    let where = 'active = true AND deleted_at IS NULL';
    if (!this.isStaff(user)) {
      params.push(Number(user.partner_id));
      where += ' AND owner_partner_id = $1';
    }
    const rows = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_master_document WHERE ${where} ORDER BY created_at DESC LIMIT 300`,
      params,
    );
    return rows.map((row: any) => this.map(row));
  }

  async create(user: any, dto: CreateMasterDocumentDto, file?: Express.Multer.File) {
    await this.ensureTable();
    if (!file) throw new BadRequestException('Archivo requerido');
    const [row] = await this.dataSource.query(
      `INSERT INTO marketplace.marketplace_master_document
        (uuid, active, owner_partner_id, operation_id, operation_type, quotation_id, document_type, document_number,
         title, original_name, stored_path, mime_type, file_size, status, issued_at, expires_at, metadata, created_by)
       VALUES (gen_random_uuid(), true, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'uploaded', $12, $13, $14::jsonb, $15)
       RETURNING *`,
      [
        Number(user.partner_id),
        dto.operationId ? Number(dto.operationId) : null,
        dto.operationType ?? null,
        dto.quotationId ? Number(dto.quotationId) : null,
        dto.documentType,
        dto.documentNumber ?? null,
        dto.title,
        file.originalname,
        file.path,
        file.mimetype,
        file.size,
        dto.issuedAt ?? null,
        dto.expiresAt ?? null,
        JSON.stringify(dto.metadata ?? {}),
        Number(user.sub),
      ],
    );
    return this.map(row);
  }

  async review(user: any, id: string, dto: ReviewMasterDocumentDto) {
    await this.ensureTable();
    if (!this.isStaff(user)) throw new ForbiddenException('Solo personal autorizado puede revisar documentos maestros.');
    if (dto.status === 'rejected' && !dto.rejectionReason) throw new BadRequestException('Indica el motivo de rechazo.');

    const [row] = await this.dataSource.query(
      `UPDATE marketplace.marketplace_master_document
       SET status = $1,
           approved_by = CASE WHEN $1 = 'approved' THEN $2 ELSE approved_by END,
           approved_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE approved_at END,
           rejection_reason = $3,
           updated_at = NOW()
       WHERE id = $4 AND active = true AND deleted_at IS NULL
       RETURNING *`,
      [dto.status, Number(user.sub), dto.rejectionReason ?? null, Number(id)],
    );
    if (!row) throw new NotFoundException('Documento maestro no encontrado');
    return this.map(row);
  }
}
