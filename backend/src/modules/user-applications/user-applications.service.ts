import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  CreateUserApplicationDto,
  ReviewApplicationDto,
  ReviewDocumentDto,
  UpdateUserApplicationDto,
} from './dto/user-application.dto';

@Injectable()
export class UserApplicationsService {
  constructor(private readonly dataSource: DataSource) {}

  private readonly profileGroupMap: Record<string, string[]> = {
    importer_exporter: ['customer.company_admin', 'customer.importer', 'customer.exporter'],
    customs_agent: ['customs.agency_admin', 'customs.agent'],
    carrier: ['carrier.admin', 'carrier.dispatcher'],
    agd_operator: ['agd.admin', 'agd.warehouse_supervisor'],
    port_operator: ['tos.admin', 'tos.appointment_planner'],
    authorized_consultant: ['audit.institutional_observer'],
    legal_representative: ['customer.company_admin'],
  };

  private readonly profileProviderTypeMap: Record<string, string> = {
    customs_agent: 'customs_agent',
    carrier: 'carrier',
    agd_operator: 'agd',
    port_operator: 'port_operator',
  };

  private isReviewer(user: { roles?: string[] }) {
    return (user.roles ?? []).some((role) => /admin|superadmin|user_manager|backoffice/i.test(role));
  }

  private async ensureTables() {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.marketplace_profile_requirement (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        profile_key VARCHAR(64) NOT NULL,
        document_type VARCHAR(128) NOT NULL,
        label VARCHAR(255) NOT NULL,
        required BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 10,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(profile_key, document_type)
      )
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.marketplace_user_application (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        applicant_user_id BIGINT,
        applicant_partner_id BIGINT,
        company_name VARCHAR(255) NOT NULL,
        rif VARCHAR(64),
        requested_profile VARCHAR(64) NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'draft',
        contact_email VARCHAR(255),
        contact_phone VARCHAR(64),
        notes TEXT,
        submitted_at TIMESTAMPTZ,
        reviewed_at TIMESTAMPTZ,
        reviewed_by BIGINT,
        review_notes TEXT,
        rejection_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.marketplace_user_application_document (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
        application_id BIGINT NOT NULL REFERENCES marketplace.marketplace_user_application(id) ON DELETE CASCADE,
        document_type VARCHAR(128) NOT NULL,
        label VARCHAR(255) NOT NULL,
        original_name VARCHAR(512),
        stored_path TEXT,
        mime_type VARCHAR(128),
        file_size INTEGER DEFAULT 0,
        status VARCHAR(32) NOT NULL DEFAULT 'uploaded',
        review_notes TEXT,
        uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        reviewed_at TIMESTAMPTZ,
        reviewed_by BIGINT
      )
    `);

    const groups = [
      ['public.registered_unverified', 'public', 'Usuario registrado sin empresa validada.'],
      ['customer.company_admin', 'customer', 'Administrador de empresa cliente.'],
      ['customer.importer', 'customer', 'Importador.'],
      ['customer.exporter', 'customer', 'Exportador.'],
      ['customs.agency_admin', 'customs', 'Administrador de agencia aduanal.'],
      ['customs.agent', 'customs', 'Agente aduanal.'],
      ['carrier.admin', 'carrier', 'Administrador de transportista.'],
      ['carrier.dispatcher', 'carrier', 'Planificador de transporte.'],
      ['agd.admin', 'agd', 'Administrador AGD.'],
      ['agd.warehouse_supervisor', 'agd', 'Supervisor de almacén.'],
      ['tos.admin', 'tos', 'Administrador TOS.'],
      ['tos.appointment_planner', 'tos', 'Planificador de citas.'],
      ['audit.institutional_observer', 'audit', 'Observador institucional autorizado.'],
    ];
    for (const [name, category, description] of groups) {
      await this.dataSource.query(
        `INSERT INTO odoo_ref.res_groups (name, category, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO NOTHING`,
        [name, category, description],
      );
    }
  }

  private slugify(input: string) {
    return input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `empresa-${Date.now()}`;
  }

  private async assignGroups(application: any) {
    const groups = this.profileGroupMap[application.requested_profile] ?? [];
    for (const groupName of groups) {
      await this.dataSource.query(
        `INSERT INTO odoo_ref.res_groups_users_rel (group_id, user_id)
         SELECT g.id, $2
         FROM odoo_ref.res_groups g
         WHERE g.name = $1
         ON CONFLICT DO NOTHING`,
        [groupName, Number(application.applicant_user_id)],
      );
    }
    if (groups.length > 0) {
      await this.dataSource.query(
        `DELETE FROM odoo_ref.res_groups_users_rel rel
         USING odoo_ref.res_groups g
         WHERE rel.group_id = g.id
           AND rel.user_id = $1
           AND g.name = 'public.registered_unverified'`,
        [Number(application.applicant_user_id)],
      );
    }
  }

  private async ensureProvider(application: any, reviewerUserId: number) {
    const providerType = this.profileProviderTypeMap[application.requested_profile];
    if (!providerType) return null;

    const [existing] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_provider
       WHERE partner_id = $1 AND provider_type = $2 AND active = true
       LIMIT 1`,
      [Number(application.applicant_partner_id), providerType],
    );
    if (existing) {
      await this.dataSource.query(
        `UPDATE marketplace.marketplace_provider
         SET status = 'verified', legal_name = $1, tax_id = COALESCE($2, tax_id), updated_by = $3, updated_at = NOW()
         WHERE id = $4`,
        [application.company_name, application.rif ?? null, reviewerUserId, existing.id],
      );
      return existing.id;
    }

    const baseSlug = this.slugify(application.company_name);
    const [provider] = await this.dataSource.query(
      `INSERT INTO marketplace.marketplace_provider
         (uuid, active, created_by, partner_id, provider_type, legal_name, trade_name, tax_id, slug, status, metadata)
       VALUES (
         gen_random_uuid(), true, $1, $2, $3, $4, $4, $5,
         CASE
           WHEN NOT EXISTS (SELECT 1 FROM marketplace.marketplace_provider WHERE slug = $6) THEN $6
           ELSE $6 || '-' || FLOOR(EXTRACT(EPOCH FROM NOW()))::text
         END,
         'verified',
         jsonb_build_object('source', 'user_application', 'applicationId', $7::text)
       )
       RETURNING id`,
      [reviewerUserId, Number(application.applicant_partner_id), providerType, application.company_name, application.rif ?? null, baseSlug, String(application.id)],
    );

    await this.dataSource.query(
      `INSERT INTO marketplace.marketplace_provider_verification
         (provider_id, reviewer_id, action, notes, reviewed_at)
       VALUES ($1, $2, 'verified', 'Aprobado desde solicitud de habilitación', NOW())`,
      [provider.id, reviewerUserId],
    );
    return provider.id;
  }

  private async activateApplicationSideEffects(application: any, reviewerUserId: number) {
    await this.assignGroups(application);
    await this.dataSource.query(
      `UPDATE odoo_ref.res_partner
       SET name = $1, vat = COALESCE($2, vat), email = COALESCE($3, email), phone = COALESCE($4, phone), company_type = 'company', updated_at = NOW()
       WHERE id = $5`,
      [application.company_name, application.rif ?? null, application.contact_email ?? null, application.contact_phone ?? null, Number(application.applicant_partner_id)],
    );
    return this.ensureProvider(application, reviewerUserId);
  }

  private mapApplication(row: any, documents: any[] = []) {
    return {
      id: String(row.id),
      uuid: row.uuid,
      applicantUserId: row.applicant_user_id != null ? String(row.applicant_user_id) : null,
      applicantPartnerId: row.applicant_partner_id != null ? String(row.applicant_partner_id) : null,
      companyName: row.company_name,
      rif: row.rif,
      requestedProfile: row.requested_profile,
      status: row.status,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      notes: row.notes,
      submittedAt: row.submitted_at,
      reviewedAt: row.reviewed_at,
      reviewedBy: row.reviewed_by != null ? String(row.reviewed_by) : null,
      reviewNotes: row.review_notes,
      rejectionReason: row.rejection_reason,
      createdAt: row.created_at,
      documents: documents.map((doc) => ({
        id: String(doc.id),
        applicationId: String(doc.application_id),
        documentType: doc.document_type,
        label: doc.label,
        originalName: doc.original_name,
        url: doc.stored_path ? `/uploads/user-applications/${String(doc.stored_path).split(/[\\/]/).pop()}` : null,
        status: doc.status,
        reviewNotes: doc.review_notes,
        uploadedAt: doc.uploaded_at,
      })),
    };
  }

  async getRequirements(profileKey?: string) {
    await this.ensureTables();
    const params = profileKey ? [profileKey] : [];
    const rows = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_profile_requirement
       WHERE active = true ${profileKey ? 'AND profile_key = $1' : ''}
       ORDER BY profile_key, sort_order, label`,
      params,
    );
    return rows.map((row: any) => ({
      id: String(row.id),
      profileKey: row.profile_key,
      documentType: row.document_type,
      label: row.label,
      required: row.required,
      sortOrder: Number(row.sort_order),
    }));
  }

  async create(user: any, dto: CreateUserApplicationDto) {
    await this.ensureTables();
    const [row] = await this.dataSource.query(
      `INSERT INTO marketplace.marketplace_user_application
        (uuid, active, applicant_user_id, applicant_partner_id, company_name, rif, requested_profile, contact_email, contact_phone, notes)
       VALUES (gen_random_uuid(), true, $1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [user.sub, user.partner_id, dto.companyName, dto.rif ?? null, dto.requestedProfile, dto.contactEmail ?? user.login ?? null, dto.contactPhone ?? null, dto.notes ?? null],
    );
    return this.mapApplication(row);
  }

  async update(user: any, id: string, dto: UpdateUserApplicationDto) {
    const app = await this.findOwnedRaw(user, id);
    if (!['draft', 'needs_correction'].includes(app.status)) throw new BadRequestException('La solicitud no puede editarse en su estado actual.');
    const [row] = await this.dataSource.query(
      `UPDATE marketplace.marketplace_user_application
       SET company_name = COALESCE($1, company_name), rif = COALESCE($2, rif), requested_profile = COALESCE($3, requested_profile),
           contact_email = COALESCE($4, contact_email), contact_phone = COALESCE($5, contact_phone), notes = COALESCE($6, notes), updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [dto.companyName, dto.rif, dto.requestedProfile, dto.contactEmail, dto.contactPhone, dto.notes, Number(id)],
    );
    return this.mapApplication(row, await this.getDocumentRows(id));
  }

  async submit(user: any, id: string) {
    const app = await this.findOwnedRaw(user, id);
    if (!['draft', 'needs_correction'].includes(app.status)) throw new BadRequestException('La solicitud ya fue enviada.');
    const requirements = await this.getRequirements(app.requested_profile);
    const docs = await this.getDocumentRows(id);
    const uploadedTypes = new Set(docs.map((doc: any) => doc.document_type));
    const missing = requirements.filter((req: { required: boolean; documentType: string }) => req.required && !uploadedTypes.has(req.documentType));
    if (missing.length > 0) throw new BadRequestException(`Faltan documentos requeridos: ${missing.map((m: { label: string }) => m.label).join(', ')}`);

    const [row] = await this.dataSource.query(
      `UPDATE marketplace.marketplace_user_application
       SET status = 'submitted', submitted_at = NOW(), updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [Number(id)],
    );
    return this.mapApplication(row, docs);
  }

  async uploadDocument(user: any, id: string, file: Express.Multer.File, documentType: string, label?: string) {
    const app = await this.findOwnedRaw(user, id);
    if (!['draft', 'needs_correction', 'submitted', 'under_review'].includes(app.status)) throw new BadRequestException('No se pueden subir documentos en este estado.');
    const [row] = await this.dataSource.query(
      `INSERT INTO marketplace.marketplace_user_application_document
        (uuid, application_id, document_type, label, original_name, stored_path, mime_type, file_size, status)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, 'uploaded')
       RETURNING *`,
      [Number(id), documentType, label ?? documentType, file.originalname, file.path, file.mimetype, file.size],
    );
    return this.mapApplication(app, [row]).documents[0];
  }

  async findMine(user: any) {
    await this.ensureTables();
    const rows = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_user_application
       WHERE active = true AND applicant_partner_id = $1
       ORDER BY created_at DESC`,
      [Number(user.partner_id)],
    );
    return Promise.all(rows.map(async (row: any) => this.mapApplication(row, await this.getDocumentRows(row.id))));
  }

  async findAll(user: any) {
    await this.ensureTables();
    if (!this.isReviewer(user)) throw new ForbiddenException('Solo gestores pueden revisar solicitudes.');
    const rows = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_user_application WHERE active = true ORDER BY created_at DESC LIMIT 300`,
    );
    return Promise.all(rows.map(async (row: any) => this.mapApplication(row, await this.getDocumentRows(row.id))));
  }

  async findOne(user: any, id: string) {
    await this.ensureTables();
    const [row] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_user_application WHERE id = $1 AND active = true`,
      [Number(id)],
    );
    if (!row) throw new NotFoundException('Solicitud no encontrada');
    if (!this.isReviewer(user) && Number(row.applicant_partner_id) !== Number(user.partner_id)) throw new ForbiddenException('Sin acceso a esta solicitud');
    return this.mapApplication(row, await this.getDocumentRows(id));
  }

  async review(user: any, id: string, dto: ReviewApplicationDto) {
    await this.ensureTables();
    if (!this.isReviewer(user)) throw new ForbiddenException('Solo gestores pueden revisar solicitudes.');
    if (dto.action === 'rejected' && !dto.rejectionReason) throw new BadRequestException('Indica el motivo de rechazo.');
    const [existing] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_user_application WHERE id = $1 AND active = true`,
      [Number(id)],
    );
    if (!existing) throw new NotFoundException('Solicitud no encontrada');

    let providerId: number | null = null;
    if (['approved', 'active'].includes(dto.action)) {
      providerId = await this.activateApplicationSideEffects(existing, Number(user.sub));
    }

    const [row] = await this.dataSource.query(
      `UPDATE marketplace.marketplace_user_application
       SET status = $1,
           reviewed_at = NOW(),
           reviewed_by = $2,
           review_notes = $3,
           rejection_reason = $4,
           notes = CASE WHEN $6::text IS NULL THEN notes ELSE CONCAT(COALESCE(notes, ''), E'\nProveedor vinculado: ', $6::text) END,
           updated_at = NOW()
       WHERE id = $5 AND active = true RETURNING *`,
      [dto.action, user.sub, dto.reviewNotes ?? null, dto.rejectionReason ?? null, Number(id), providerId != null ? String(providerId) : null],
    );
    if (!row) throw new NotFoundException('Solicitud no encontrada');
    return this.mapApplication(row, await this.getDocumentRows(id));
  }

  async reviewDocument(user: any, applicationId: string, docId: string, dto: ReviewDocumentDto) {
    await this.ensureTables();
    if (!this.isReviewer(user)) throw new ForbiddenException('Solo gestores pueden revisar documentos.');
    const [row] = await this.dataSource.query(
      `UPDATE marketplace.marketplace_user_application_document
       SET status = $1, review_notes = $2, reviewed_at = NOW(), reviewed_by = $3
       WHERE id = $4 AND application_id = $5 RETURNING *`,
      [dto.status, dto.reviewNotes ?? null, user.sub, Number(docId), Number(applicationId)],
    );
    if (!row) throw new NotFoundException('Documento no encontrado');
    return this.mapApplication({ id: applicationId }, [row]).documents[0];
  }

  private async findOwnedRaw(user: any, id: string) {
    await this.ensureTables();
    const [row] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_user_application WHERE id = $1 AND active = true`,
      [Number(id)],
    );
    if (!row) throw new NotFoundException('Solicitud no encontrada');
    if (Number(row.applicant_partner_id) !== Number(user.partner_id) && !this.isReviewer(user)) throw new ForbiddenException('Sin acceso a esta solicitud');
    return row;
  }

  private async getDocumentRows(applicationId: string | number) {
    return this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_user_application_document WHERE application_id = $1 ORDER BY uploaded_at ASC`,
      [Number(applicationId)],
    );
  }
}
