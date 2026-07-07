import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as nodePath from 'node:path';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { LogisticsCart } from './entities/cart.entity';
import { LogisticsCartLine } from './entities/cart-line.entity';
import { Quotation } from './entities/quotation.entity';
import { QuotationLine } from './entities/quotation-line.entity';
import { LogisticsOrder } from './entities/logistics-order.entity';
import { LogisticsOrderLine } from './entities/logistics-order-line.entity';
import { ProviderSuborder } from './entities/provider-suborder.entity';
import {
  AddToCartDto, RequestQuotationDto,
  UpdateQuotationPriceDto, AcceptQuotationDto,
  UpdateSuborderStateDto,
  UpdateQuotationProcessStatusDto,
  UpdateQuotationDocumentStatusDto,
  RegisterQuotationPaymentDto,
} from './dto/orders.dto';
import { getRequirements, findRequirementParty, AGENT_DELIVERABLES } from './document-requirements';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(LogisticsCart) private cartRepo: Repository<LogisticsCart>,
    @InjectRepository(LogisticsCartLine) private cartLineRepo: Repository<LogisticsCartLine>,
    @InjectRepository(Quotation) private quotationRepo: Repository<Quotation>,
    @InjectRepository(QuotationLine) private quotationLineRepo: Repository<QuotationLine>,
    @InjectRepository(LogisticsOrder) private orderRepo: Repository<LogisticsOrder>,
    @InjectRepository(LogisticsOrderLine) private orderLineRepo: Repository<LogisticsOrderLine>,
    @InjectRepository(ProviderSuborder) private suborderRepo: Repository<ProviderSuborder>,
    private dataSource: DataSource,
  ) {}

  // ────────────────────────────────────────────────────────────────────────────
  // Cart
  // ────────────────────────────────────────────────────────────────────────────

  async getCart(clientPartnerId: string) {
    let cart = await this.cartRepo.findOne({
      where: { clientPartnerId, state: 'open', active: true },
      relations: ['lines'],
      order: { createdAt: 'DESC' },
    });
    if (!cart) {
      cart = this.cartRepo.create({ clientPartnerId, state: 'open' });
      cart = await this.cartRepo.save(cart);
      cart.lines = [];
    }
    return cart;
  }

  async addToCart(clientPartnerId: string, dto: AddToCartDto) {
    const cart = await this.getCart(clientPartnerId);
    const line = this.cartLineRepo.create({
      cartId: cart.id,
      serviceId: dto.serviceId,
      providerId: dto.providerId,
      quantity: dto.quantity.toString(),
      metadata: dto.metadata ?? {},
    });
    return this.cartLineRepo.save(line);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Quotations  (consultas/escrituras en crudo: la tabla real difiere de la entidad)
  //   quotation: client_id, provider_id (un solo proveedor), reference_number,
  //   status, currency_code, total_amount, client_notes/provider_notes
  // ────────────────────────────────────────────────────────────────────────────

  private mapQuotationRow(r: any) {
    return {
      id: String(r.id),
      uuid: r.uuid,
      quotationNumber: r.reference_number,
      clientPartnerId: r.client_id != null ? String(r.client_id) : null,
      clientName: r.client_name ?? null,
      providerId: r.provider_id != null ? String(r.provider_id) : null,
      operationType: 'import',
      state: ({ rfq: 'requested', quoted: 'sent' } as Record<string, string>)[r.status] ?? r.status,
      currencyCode: r.currency_code,
      amountUntaxed: r.total_amount,
      amountTax: '0.00',
      amountTotal: r.total_amount,
      validUntil: r.valid_until,
      cargoSummary: {},
      origin: {},
      destination: {},
      notes: r.client_notes ?? null,
      createdAt: r.created_at,
    };
  }

  private async loadQuotationLines(quotationId: string, providerId: string | null) {
    const rows = await this.dataSource.query(
      `SELECT id, service_id, quantity, unit_price, subtotal, tax_amount, conditions
       FROM marketplace.marketplace_quotation_line WHERE quotation_id = $1 ORDER BY id`,
      [Number(quotationId)],
    );
    return rows.map((l: any) => ({
      id: String(l.id),
      serviceId: String(l.service_id),
      providerId,
      quantity: l.quantity,
      unitPrice: l.unit_price,
      subtotal: l.subtotal,
      taxAmount: l.tax_amount,
      conditions: l.conditions ?? {},
      paymentPolicy: l.conditions?.paymentPolicy ?? null,
    }));
  }

  private isStaffRoles(roles: string[] = []): boolean {
    const normalized = roles.map((role) => role.toLowerCase());
    const clientRoles = ['public.client', 'public.registered_unverified', 'client', 'cliente', 'customer', 'importador', 'exportador'];
    const staffRoles = ['superadmin', 'admin_funcional', 'admin', 'backoffice', 'provider', 'proveedor', 'operator', 'customs_agent', 'agente_aduanal', 'warehouse', 'wms', 'almacen', 'financial', 'risk', 'compliance', 'auditor', 'carrier', 'transportista', 'transporte', 'driver', 'dispatcher', 'container_yard', 'yard', 'patio', 'patio_contenedores', 'container_operator', 'yard_operator'];
    if (normalized.some((role) => staffRoles.includes(role))) return true;
    if (normalized.some((role) => /^(platform|customs|agd|tos|carrier|provider|finance|audit)\./.test(role))) return true;
    return normalized.some((role) => !clientRoles.includes(role));
  }

  private async ensureQuotationLineConditionsColumn(manager: Pick<DataSource, 'query'> = this.dataSource) {
    const [column] = await manager.query(
      `SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'marketplace'
         AND table_name = 'marketplace_quotation_line'
         AND column_name = 'conditions'
       LIMIT 1`,
    );
    if (column) return;

    await manager.query(`
      ALTER TABLE marketplace.marketplace_quotation_line
      ADD COLUMN IF NOT EXISTS conditions JSONB NOT NULL DEFAULT '{}'::JSONB
    `);
  }

  private buildQuotationLineConditions(dto: RequestQuotationDto, serviceScope?: Record<string, any> | null) {
    return {
      paymentPolicy: serviceScope?.paymentPolicy ?? null,
      operationType: dto.operationType,
      origin: dto.origin ?? {},
      destination: dto.destination ?? {},
      cargoSummary: dto.cargoSummary ?? {},
    };
  }

  private async createMarketplaceOperationForOrder(
    manager: Pick<DataSource, 'query'>,
    input: {
      orderId: number;
      clientId: number;
      providerId: number;
      quotationId: number;
      operationType?: string;
      origin?: Record<string, any>;
      destination?: Record<string, any>;
    },
  ) {
    const normalizedType = input.operationType === 'export' ? 'export' : 'import';
    const reference = `${normalizedType === 'export' ? 'EXP' : 'IMP'}-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;
    const metadata = JSON.stringify({
      source: 'quotation_acceptance',
      quotationId: String(input.quotationId),
      providerId: String(input.providerId),
      origin: input.origin ?? {},
      destination: input.destination ?? {},
    });

    if (normalizedType === 'export') {
      const [operation] = await manager.query(
        `INSERT INTO marketplace.marketplace_export_operation
           (uuid, active, order_id, client_id, customs_agent_id, reference_number, status, origin_country, destination_country, metadata)
         VALUES (gen_random_uuid(), true, $1, $2, NULL, $3, 'draft', $4, $5, $6::jsonb)
         RETURNING id, reference_number`,
        [
          input.orderId,
          input.clientId,
          reference,
          input.origin?.countryCode ?? input.origin?.country ?? null,
          input.destination?.countryCode ?? input.destination?.country ?? null,
          metadata,
        ],
      );
      return { id: Number(operation.id), type: 'export' as const, referenceNumber: operation.reference_number };
    }

    const [operation] = await manager.query(
      `INSERT INTO marketplace.marketplace_import_operation
         (uuid, active, order_id, client_id, customs_agent_id, reference_number, status, origin_country, destination_country, metadata)
       VALUES (gen_random_uuid(), true, $1, $2, NULL, $3, 'draft', $4, $5, $6::jsonb)
       RETURNING id, reference_number`,
      [
        input.orderId,
        input.clientId,
        reference,
        input.origin?.countryCode ?? input.origin?.country ?? null,
        input.destination?.countryCode ?? input.destination?.country ?? null,
        metadata,
      ],
    );
    return { id: Number(operation.id), type: 'import' as const, referenceNumber: operation.reference_number };
  }

  private async ensureQuotationDocumentsTable() {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.quotation_document (
        id BIGSERIAL PRIMARY KEY,
        quotation_id BIGINT NOT NULL,
        doc_type VARCHAR(128) NOT NULL,
        doc_label VARCHAR(255) NOT NULL,
        original_name VARCHAR(512) NOT NULL,
        stored_path TEXT NOT NULL,
        mime_type VARCHAR(128),
        file_size INTEGER DEFAULT 0,
        status VARCHAR(32) NOT NULL DEFAULT 'uploaded',
        rejection_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  private async ensureQuotationProcessStateTable() {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.quotation_process_state (
        quotation_id BIGINT PRIMARY KEY,
        current_status_key VARCHAR(64) NOT NULL,
        notes TEXT,
        updated_by BIGINT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  private async getCurrentProcessStatusKey(quotationId: string): Promise<string | null> {
    await this.ensureQuotationProcessStateTable();
    const [row] = await this.dataSource.query(
      `SELECT current_status_key FROM marketplace.quotation_process_state WHERE quotation_id = $1`,
      [Number(quotationId)],
    );
    return row?.current_status_key ?? null;
  }

  private async assertQuotationAccess(id: string, user: { partner_id: string | number; roles?: string[] }) {
    const [q] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_quotation WHERE id = $1 AND active = true`,
      [Number(id)],
    );
    if (!q) throw new NotFoundException(`Quotation ${id} not found`);
    if (this.isStaffRoles(user.roles)) return q;
    if (Number(q.client_id) !== Number(user.partner_id)) throw new ForbiddenException('Sin acceso a esta cotización');
    return q;
  }

  private async assertQuotationProviderAccess(id: string, user: { partner_id: string | number; roles?: string[] }) {
    const [q] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_quotation WHERE id = $1 AND active = true`,
      [Number(id)],
    );
    if (!q) throw new NotFoundException(`Quotation ${id} not found`);
    if ((user.roles ?? []).some((r) => /admin|superadmin/i.test(r))) return q;

    const [provider] = await this.dataSource.query(
      `SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $1 AND active = true LIMIT 1`,
      [Number(user.partner_id)],
    );
    const providerIds = [Number(user.partner_id), provider?.id != null ? Number(provider.id) : null].filter((v) => v != null);
    if (!providerIds.includes(Number(q.provider_id))) {
      throw new ForbiddenException('Solo el proveedor asignado puede cambiar el estado del expediente.');
    }
    return q;
  }

  async requestQuotation(user: { partner_id: string | number; roles?: string[] }, dto: RequestQuotationDto) {
    await this.ensureQuotationLineConditionsColumn();

    const [serviceRow] = await this.dataSource.query(
      `SELECT mp.provider_type, ls.service_scope
       FROM marketplace.marketplace_provider mp
       LEFT JOIN marketplace.marketplace_logistics_service ls ON ls.id = $2 AND ls.active = true
       WHERE mp.id = $1 AND mp.active = true`,
      [Number(dto.providerId), Number(dto.serviceId)],
    );
    const clientPartnerId = String(user.partner_id);
    const reference = `RFQ-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;
    return this.dataSource.transaction(async (manager) => {
      const [q] = await manager.query(
        `INSERT INTO marketplace.marketplace_quotation
           (uuid, active, client_id, provider_id, reference_number, status, currency_code, total_amount, client_notes)
         VALUES (gen_random_uuid(), true, $1, $2, $3, 'rfq', 'USD', 0, $4)
         RETURNING *`,
        [Number(clientPartnerId), Number(dto.providerId), reference, dto.notes ?? null],
      );
      await manager.query(
        `INSERT INTO marketplace.marketplace_quotation_line
           (uuid, quotation_id, service_id, quantity, unit_price, subtotal, tax_amount, total, conditions)
          VALUES (gen_random_uuid(), $1, $2, $3, 0, 0, 0, 0, $4::jsonb)`,
        [q.id, Number(dto.serviceId), (dto.quantity ?? 1).toString(), JSON.stringify(this.buildQuotationLineConditions(dto, serviceRow?.service_scope ?? null))],
      );
      const mapped = this.mapQuotationRow(q);
      return { ...mapped, lines: await this.loadQuotationLines(mapped.id, mapped.providerId) };
    });
  }

  async getClientQuotations(user: { partner_id: string | number; roles?: string[] }) {
    const params: any[] = [];
    let where = 'active = true';
    if (!this.isStaffRoles(user.roles)) {
      params.push(Number(user.partner_id));
      where += ' AND client_id = $1';
    }
    const rows = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_quotation WHERE ${where} ORDER BY created_at DESC`,
      params,
    );
    const out = [];
    for (const r of rows) {
      const m = this.mapQuotationRow(r);
      out.push({ ...m, lines: await this.loadQuotationLines(m.id, m.providerId) });
    }
    return out;
  }

  async getProviderQuotations(partnerId: string | number) {
    const rows = await this.dataSource.query(
      `SELECT q.*, p.name AS client_name
       FROM marketplace.marketplace_quotation q
       LEFT JOIN odoo_ref.res_partner p ON p.id = q.client_id
       WHERE q.active = true AND (q.provider_id = $1
         OR q.provider_id IN (SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $1))
       ORDER BY q.created_at DESC`,
      [Number(partnerId)],
    );
    const out = [];
    for (const r of rows) {
      const m = this.mapQuotationRow(r);
      out.push({ ...m, lines: await this.loadQuotationLines(m.id, m.providerId) });
    }
    return out;
  }

  async getQuotationById(id: string, user?: { partner_id: string | number; roles?: string[] }) {
    const r = user
      ? await this.assertQuotationAccess(id, user)
      : (await this.dataSource.query(`SELECT * FROM marketplace.marketplace_quotation WHERE id = $1 AND active = true`, [Number(id)]))[0];
    if (!r) throw new NotFoundException(`Quotation ${id} not found`);
    const m = this.mapQuotationRow(r);
    return {
      ...m,
      lines: await this.loadQuotationLines(m.id, m.providerId),
      documents: await this.getDocumentsByQuotation(id, user),
      currentProcessStatusKey: await this.getCurrentProcessStatusKey(id),
    };
  }

  private mapDocument(doc: any) {
    const storedPath = doc.stored_path ?? doc.file_path ?? doc.path ?? null;
    const filename = storedPath ? nodePath.basename(String(storedPath)) : '';
    return {
      id: String(doc.id),
      quotationId: String(doc.quotation_id),
      docType: doc.doc_type as string,
      docLabel: doc.doc_label as string,
      originalName: doc.original_name as string,
      url: filename ? `/uploads/quotation-docs/${filename}` : '',
      mimeType: doc.mime_type as string,
      fileSize: Number(doc.file_size),
      status: doc.status as string,
      rejectionReason: doc.rejection_reason ?? null,
      createdAt: doc.created_at,
    };
  }

  async getDocumentsByQuotation(quotationId: string, user?: { partner_id: string | number; roles?: string[] }) {
    if (user) await this.assertQuotationAccess(quotationId, user);
    await this.ensureQuotationDocumentsTable();
    const rows = await this.dataSource.query(
      `SELECT * FROM marketplace.quotation_document WHERE quotation_id = $1 ORDER BY created_at ASC`,
      [Number(quotationId)],
    );
    return rows.map((d: any) => this.mapDocument(d));
  }

  async getDocumentRequirementsForQuotation(quotationId: string, user: { partner_id: string | number; roles?: string[] }) {
    const quotation = await this.assertQuotationAccess(quotationId, user);

    const rows = await this.dataSource.query(
      `SELECT DISTINCT ON (req.type)
         req.type,
         req.label,
         req.required
       FROM (
         SELECT
           di.type_key AS type,
           di.label AS label,
           di.required AS required,
           di.sort_order AS sort_order
         FROM marketplace.marketplace_quotation_line ql
         INNER JOIN marketplace.marketplace_service_doc_input di
           ON di.service_id = ql.service_id AND di.active = true
         WHERE ql.quotation_id = $1

         UNION ALL

         SELECT
           COALESCE(NULLIF(sr.code, ''), LOWER(REGEXP_REPLACE(sr.name, '[^a-zA-Z0-9]+', '_', 'g'))) AS type,
           sr.name AS label,
           sr.mandatory AS required,
           sr.sort_order AS sort_order
         FROM marketplace.marketplace_quotation_line ql
         INNER JOIN marketplace.marketplace_service_requirement sr
           ON sr.service_id = ql.service_id
          AND sr.active = true
          AND sr.deleted_at IS NULL
          AND sr.requirement_type IN ('document', 'permit')
         WHERE ql.quotation_id = $1
       ) req
       WHERE req.type IS NOT NULL AND req.label IS NOT NULL
       ORDER BY req.type, req.sort_order ASC, req.label ASC`,
      [Number(quotationId)],
    );

    const operationType = quotation.operation_type ?? quotation.metadata?.operationType ?? 'import';

    if (rows.length > 0) {
      // Los requisitos de la BD son insumos del cliente; se anexan los entregables del agente.
      const clientDocs = rows.map((row: { type: string; label: string; required: boolean }) => ({
        type: row.type,
        label: row.label,
        required: row.required,
        party: 'client' as const,
      }));
      const agentDocs = AGENT_DELIVERABLES[operationType] ?? AGENT_DELIVERABLES.import;
      return [...clientDocs, ...agentDocs];
    }

    return getRequirements(operationType);
  }

  async getProcessStatusesForQuotation(quotationId: string, user: { partner_id: string | number; roles?: string[] }) {
    await this.assertQuotationAccess(quotationId, user);

    type ProcessStatusRow = {
      statusKey: string;
      label: string;
      color: string | null;
      isFinal: boolean;
      sortOrder: number | string | null;
    };

    type ProcessStatus = {
      statusKey: string;
      label: string;
      color: string;
      isFinal: boolean;
      sortOrder: number;
    };

    const rows = await this.dataSource.query<ProcessStatusRow[]>(
      `SELECT DISTINCT ON (status.status_key)
         status.status_key AS "statusKey",
         status.label,
         status.color,
         status.is_final AS "isFinal",
         status.sort_order AS "sortOrder"
       FROM marketplace.marketplace_quotation_line ql
       INNER JOIN marketplace.marketplace_service_doc_status status
         ON status.service_id = ql.service_id AND status.active = true
       WHERE ql.quotation_id = $1
       ORDER BY status.status_key, status.sort_order ASC, status.label ASC`,
      [Number(quotationId)],
    );

    if (rows.length > 0) {
      return rows
        .map((row): ProcessStatus => ({
          statusKey: row.statusKey,
          label: row.label,
          color: row.color ?? 'gray',
          isFinal: !!row.isFinal,
          sortOrder: Number(row.sortOrder ?? 0),
        }))
        .sort((a: ProcessStatus, b: ProcessStatus) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    }

    return [
      { statusKey: 'request_sent', label: 'Solicitud enviada', color: 'green', isFinal: false, sortOrder: 0 },
      { statusKey: 'document_review', label: 'Revision documental', color: 'blue', isFinal: false, sortOrder: 1 },
      { statusKey: 'proposal_sent', label: 'Propuesta recibida', color: 'blue', isFinal: false, sortOrder: 2 },
      { statusKey: 'service_confirmed', label: 'Servicio confirmado', color: 'blue', isFinal: true, sortOrder: 3 },
    ];
  }

  async updateQuotationProcessStatus(
    quotationId: string,
    user: { sub?: string | number; partner_id: string | number; roles?: string[] },
    dto: UpdateQuotationProcessStatusDto,
  ) {
    await this.assertQuotationProviderAccess(quotationId, user);
    const statuses = await this.getProcessStatusesForQuotation(quotationId, user);
    const exists = statuses.some((status: { statusKey: string }) => status.statusKey === dto.statusKey);
    if (!exists) throw new BadRequestException('Estado de expediente no permitido para esta cotización.');

    await this.ensureQuotationProcessStateTable();
    await this.dataSource.query(
      `INSERT INTO marketplace.quotation_process_state
         (quotation_id, current_status_key, notes, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (quotation_id)
       DO UPDATE SET current_status_key = $2, notes = $3, updated_by = $4, updated_at = NOW()`,
      [Number(quotationId), dto.statusKey, dto.notes ?? null, user.sub != null ? Number(user.sub) : null],
    );

    return this.getQuotationById(quotationId, user);
  }

  async uploadDocument(
    quotationId: string,
    user: { partner_id: string | number; roles?: string[] },
    file: Express.Multer.File,
    docType: string,
    docLabel: string,
  ) {
    const quotation = await this.assertQuotationAccess(quotationId, user);

    // El cliente solo puede subir sus propios documentos (insumos). Los entregables
    // del agente aduanal (DUA, liquidación, levante) los aporta el staff, no el cliente.
    if (!this.isStaffRoles(user.roles)) {
      const operationType = quotation.operation_type ?? quotation.metadata?.operationType ?? 'import';
      if (findRequirementParty(operationType, docType) === 'agent') {
        throw new ForbiddenException('Este documento es un entregable del agente aduanal; el cliente no puede subirlo.');
      }
    }

    await this.ensureQuotationDocumentsTable();

    const [doc] = await this.dataSource.query(
      `INSERT INTO marketplace.quotation_document
         (quotation_id, doc_type, doc_label, original_name, stored_path, mime_type, file_size, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'uploaded')
       RETURNING *`,
      [Number(quotationId), docType, docLabel, file.originalname, file.path, file.mimetype, file.size],
    );
    return this.mapDocument(doc);
  }

  async updateQuotationDocumentStatus(
    quotationId: string,
    docId: string,
    user: { partner_id: string | number; roles?: string[] },
    dto: UpdateQuotationDocumentStatusDto,
  ) {
    await this.assertQuotationProviderAccess(quotationId, user);
    await this.ensureQuotationDocumentsTable();

    if (dto.status === 'rejected' && !dto.rejectionReason?.trim()) {
      throw new BadRequestException('Indica el motivo del rechazo.');
    }

    const [doc] = await this.dataSource.query(
      `UPDATE marketplace.quotation_document
       SET status = $1,
           rejection_reason = $2,
           updated_at = NOW()
       WHERE id = $3 AND quotation_id = $4
       RETURNING *`,
      [dto.status, dto.status === 'rejected' ? dto.rejectionReason?.trim() ?? null : null, Number(docId), Number(quotationId)],
    );

    if (!doc) throw new NotFoundException('Documento no encontrado.');
    return this.mapDocument(doc);
  }

  async updateQuotationPrice(id: string, _providerId: string, dto: UpdateQuotationPriceDto) {
    const [q] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_quotation WHERE id = $1 AND active = true`,
      [Number(id)],
    );
    if (!q) throw new NotFoundException('Quotation not found');
    if (!['rfq', 'quoted'].includes(q.status)) {
      throw new BadRequestException('Quotation cannot be priced in its current state');
    }

    let total = 0;
    for (const update of dto.lines) {
      const [line] = await this.dataSource.query(
        `SELECT * FROM marketplace.marketplace_quotation_line WHERE id = $1 AND quotation_id = $2`,
        [Number(update.lineId), Number(id)],
      );
      if (!line) continue;
      const qty = parseFloat(line.quantity);
      const unitPrice = update.unitPrice;
      const tax = update.taxAmount ?? 0;
      const subtotal = qty * unitPrice;
      const lineTotal = subtotal + tax;
      await this.dataSource.query(
        `UPDATE marketplace.marketplace_quotation_line
         SET unit_price = $1, tax_amount = $2, subtotal = $3, total = $4, updated_at = NOW() WHERE id = $5`,
        [unitPrice.toString(), tax.toString(), subtotal.toFixed(2), lineTotal.toFixed(2), line.id],
      );
      total += lineTotal;
    }

    await this.dataSource.query(
      `UPDATE marketplace.marketplace_quotation
       SET status = 'quoted', total_amount = $1, valid_until = $2, provider_notes = $3, updated_at = NOW()
       WHERE id = $4`,
      [total.toFixed(2), dto.validUntil ?? null, dto.providerNotes ?? null, Number(id)],
    );
    return this.getQuotationById(id);
  }

  async acceptQuotation(id: string, clientPartnerId: string, dto: AcceptQuotationDto) {
    return this.dataSource.transaction(async (manager) => {
      // La tabla usa client_id + status (no client_partner_id ni state)
      const [q] = await manager.query(
        `SELECT * FROM marketplace.marketplace_quotation WHERE id = $1 AND client_id = $2 AND active = true`,
        [Number(id), Number(clientPartnerId)],
      );
      if (!q) throw new NotFoundException('Quotation not found');
      if (q.status !== 'quoted') {
        throw new BadRequestException('Only a sent (quoted) quotation can be accepted');
      }

      await manager.query(
        `UPDATE marketplace.marketplace_quotation SET status = 'accepted', updated_at = NOW() WHERE id = $1`,
        [q.id],
      );

      const lines = await manager.query(
        `SELECT * FROM marketplace.marketplace_quotation_line WHERE quotation_id = $1`,
        [q.id],
      );
      const firstConditions = lines[0]?.conditions ?? {};
      const operationType = firstConditions.operationType ?? 'import';
      const origin = firstConditions.origin ?? {};
      const destination = firstConditions.destination ?? {};
      const cargoSummary = firstConditions.cargoSummary ?? {};

      // Crear la orden master
      const orderRef = `ORD-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;
      const meta = JSON.stringify({
        operationType: 'import',
        quotationId: String(q.id),
        paymentState: 'pending',
        notes: dto.clientNotes ?? q.client_notes ?? null,
      });
      const [order] = await manager.query(
        `INSERT INTO marketplace.marketplace_logistics_order
           (uuid, active, client_id, reference_number, status, currency_code, total_amount, metadata)
         VALUES (gen_random_uuid(), true, $1, $2, 'confirmed', $3, $4, $5::jsonb)
         RETURNING id, reference_number`,
        [q.client_id, orderRef, q.currency_code, q.total_amount, meta],
      );

      // Crear líneas de orden
      for (const l of lines) {
        await manager.query(
          `INSERT INTO marketplace.marketplace_logistics_order_line
             (uuid, order_id, quotation_line_id, service_id, quantity, unit_price, subtotal, tax_amount, total)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8)`,
          [order.id, l.id, l.service_id, l.quantity, l.unit_price, l.subtotal, l.tax_amount, l.total ?? l.subtotal],
        );
      }

      const operation = await this.createMarketplaceOperationForOrder(manager, {
        orderId: Number(order.id),
        clientId: Number(q.client_id),
        providerId: Number(q.provider_id),
        quotationId: Number(q.id),
        operationType,
        origin,
        destination,
      });

      // Crear suborden para el proveedor
      const subRef = `SUB-${order.id}-${Date.now().toString().slice(-6)}`;
      const [sub] = await manager.query(
        `INSERT INTO marketplace.marketplace_provider_suborder
           (uuid, active, master_order_id, provider_id, quotation_id, reference_number, status, currency_code, total_amount)
         VALUES (gen_random_uuid(), true, $1, $2, $3, $4, 'pending', $5, $6)
         RETURNING id, reference_number`,
        [order.id, q.provider_id, q.id, subRef, q.currency_code, q.total_amount],
      );

      // Flujo real: si el proveedor es carrier, crear su orden de transporte
      // (la ve en "Rastreo de Transporte" y puede actualizar estado + tracking).
      const [prov] = await manager.query(
        `SELECT mp.provider_type, bool_or(ls.service_scope->>'providerType' = 'carrier') AS service_is_carrier
         FROM marketplace.marketplace_provider mp
         LEFT JOIN marketplace.marketplace_quotation_line ql ON ql.quotation_id = $2
         LEFT JOIN marketplace.marketplace_logistics_service ls ON ls.id = ql.service_id
         WHERE mp.id = $1
         GROUP BY mp.provider_type`,
        [q.provider_id, q.id],
      );
      if (prov && (prov.provider_type === 'carrier' || prov.service_is_carrier === true || prov.service_is_carrier === 't')) {
        const trnRef = `TRN-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;
        const [transportOrder] = await manager.query(
          `INSERT INTO marketplace.marketplace_transport_order
             (uuid, active, transport_order_number, logistics_order_id, carrier_provider_id,
              state, origin, destination, cargo_details)
           VALUES (gen_random_uuid(), true, $1, $2, $3, 'pending', $4::jsonb, $5::jsonb, $6::jsonb)
           RETURNING id`,
          [trnRef, order.id, q.provider_id, JSON.stringify(origin), JSON.stringify(destination), JSON.stringify({ ...cargoSummary, operation })],
        );
        await manager.query(
          `INSERT INTO marketplace.marketplace_transport_tracking
             (uuid, active, transport_order_id, status, event_at, source, notes, payload)
           VALUES (gen_random_uuid(), true, $1, 'pending', NOW(), 'system', $2, $3::jsonb)`,
          [transportOrder.id, 'Orden de transporte creada desde cotización aceptada', JSON.stringify({ quotationId: String(q.id), orderId: String(order.id), operation })],
        );
      }

      return {
        orderId: String(order.id),
        orderNumber: order.reference_number,
        suborders: [{ id: String(sub.id), suborderNumber: sub.reference_number }],
      };
    });
  }

  async registerQuotationPayment(
    id: string,
    user: { partner_id: string | number; roles?: string[] },
    dto: RegisterQuotationPaymentDto,
  ) {
    const quotation = await this.assertQuotationAccess(id, user);
    if (Number(quotation.client_id) !== Number(user.partner_id) && !this.isStaffRoles(user.roles)) {
      throw new ForbiddenException('Solo el cliente puede registrar pagos de esta cotización.');
    }
    if (quotation.status !== 'accepted') {
      throw new BadRequestException('Acepta la cotización antes de registrar el pago.');
    }

    const lines = await this.loadQuotationLines(id, quotation.provider_id != null ? String(quotation.provider_id) : null);
    const policy = lines.find((line: any) => line.paymentPolicy)?.paymentPolicy;
    const firstInstallment = policy?.schedule?.[0] ?? { trigger: 'start', percent: 100 };
    const total = Number(quotation.total_amount ?? 0);
    if (!Number.isFinite(total) || total <= 0) {
      throw new BadRequestException('La cotización no tiene monto para pagar.');
    }
    const amount = Number((total * (Number(firstInstallment.percent) / 100)).toFixed(2));
    const marker = `quotationId:${id};trigger:${firstInstallment.trigger ?? 'start'}`;
    const isSimulatedGateway = dto.simulated || dto.paymentMethod === 'card';
    const paymentStatus = 'pending';
    const orderPaymentState = 'in_payment';

    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS marketplace.marketplace_payment_reference (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
        invoice_id BIGINT,
        import_operation_id BIGINT,
        export_operation_id BIGINT,
        partner_id BIGINT,
        payment_method VARCHAR(50) NOT NULL DEFAULT 'transfer',
        reference_number VARCHAR(100),
        amount NUMERIC(15,2) NOT NULL,
        currency VARCHAR(3) NOT NULL DEFAULT 'USD',
        payment_date DATE,
        status VARCHAR(30) NOT NULL DEFAULT 'pending',
        notes TEXT,
        confirmed_by BIGINT,
        confirmed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const [existing] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_payment_reference
       WHERE partner_id = $1
         AND status IN ('pending', 'confirmed')
         AND notes ILIKE $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [Number(user.partner_id), `%${marker}%`],
    );
    if (existing) {
      return {
        id: String(existing.id),
        status: existing.status,
        amount: existing.amount,
        currency: existing.currency,
        paymentMethod: existing.payment_method,
        referenceNumber: existing.reference_number,
        notes: existing.notes,
        createdAt: existing.created_at,
      };
    }

    const notes = [marker, `percent:${firstInstallment.percent}`, dto.notes?.trim()].filter(Boolean).join(' | ');
    const [payment] = await this.dataSource.query(
      `INSERT INTO marketplace.marketplace_payment_reference
         (partner_id, payment_method, reference_number, amount, currency, payment_date, status, notes, confirmed_by, confirmed_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, $6, $7, $8, $9)
       RETURNING *`,
      [
        Number(user.partner_id),
        dto.paymentMethod,
        dto.referenceNumber?.trim() || `${isSimulatedGateway ? 'SIM' : 'PAY'}-${id}-${Date.now().toString().slice(-6)}`,
        amount.toFixed(2),
        quotation.currency_code ?? 'USD',
        paymentStatus,
        notes,
        null,
        null,
      ],
    );

    await this.dataSource.query(
      `UPDATE marketplace.marketplace_logistics_order
       SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('paymentState', $2::text)
       WHERE metadata->>'quotationId' = $1`,
      [String(id), orderPaymentState],
    );

    return {
      id: String(payment.id),
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.payment_method,
      referenceNumber: payment.reference_number,
      notes: payment.notes,
      createdAt: payment.created_at,
    };
  }

  private mapPayment(row: any) {
    return {
      id: String(row.id),
      status: row.status,
      amount: row.amount,
      currency: row.currency,
      paymentMethod: row.payment_method,
      referenceNumber: row.reference_number,
      notes: row.notes,
      confirmedBy: row.confirmed_by != null ? String(row.confirmed_by) : null,
      confirmedAt: row.confirmed_at ?? null,
      createdAt: row.created_at,
    };
  }

  async getQuotationPayments(id: string, user: { partner_id: string | number; roles?: string[] }) {
    await this.assertQuotationAccess(id, user);
    const marker = `quotationId:${id};`;
    const rows = await this.dataSource.query(
      `SELECT *
       FROM marketplace.marketplace_payment_reference
       WHERE notes ILIKE $1
       ORDER BY created_at DESC`,
      [`%${marker}%`],
    );
    return rows.map((row: any) => this.mapPayment(row));
  }

  async confirmQuotationPayment(
    quotationId: string,
    paymentId: string,
    user: { sub?: string | number; partner_id: string | number; roles?: string[] },
  ) {
    const quotation = await this.assertQuotationProviderAccess(quotationId, user);
    const marker = `quotationId:${quotationId};`;
    const [payment] = await this.dataSource.query(
      `UPDATE marketplace.marketplace_payment_reference
       SET status = 'confirmed', confirmed_by = $1, confirmed_at = NOW(), updated_at = NOW()
       WHERE id = $2 AND notes ILIKE $3 AND status = 'pending'
       RETURNING *`,
      [user.sub != null ? Number(user.sub) : null, Number(paymentId), `%${marker}%`],
    );
    if (!payment) throw new NotFoundException('Pago pendiente no encontrado.');

    const [{ confirmed_total }] = await this.dataSource.query(
      `SELECT COALESCE(SUM(amount), 0) AS confirmed_total
       FROM marketplace.marketplace_payment_reference
       WHERE notes ILIKE $1 AND status = 'confirmed'`,
      [`%${marker}%`],
    );
    const total = Number(quotation.total_amount ?? 0);
    const paymentState = Number(confirmed_total) >= total ? 'paid' : 'partial';
    await this.dataSource.query(
      `UPDATE marketplace.marketplace_logistics_order
       SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('paymentState', $2::text)
       WHERE metadata->>'quotationId' = $1`,
      [String(quotationId), paymentState],
    );

    return this.mapPayment(payment);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Order & Suborder detail
  // ────────────────────────────────────────────────────────────────────────────

  async getOrderById(id: string, user: { partner_id: string | number; roles?: string[] }) {
    const isStaff = (user.roles ?? []).some(
      (r) => r !== 'public.client' && r !== 'public.registered_unverified',
    );

    const params: any[] = [Number(id)];
    let extra = '';
    if (!isStaff) {
      params.push(Number(user.partner_id));
      extra = ' AND o.client_id = $2';
    }

    const [order] = await this.dataSource.query(
      `SELECT
         o.id, o.uuid,
         o.reference_number              AS "orderNumber",
         o.client_id                     AS "clientPartnerId",
         COALESCE(o.metadata->>'operationType', 'import') AS "operationType",
         o.status                        AS "state",
         o.currency_code                 AS "currencyCode",
         o.total_amount                  AS "amountTotal",
         COALESCE(o.metadata->>'paymentState', 'pending')  AS "paymentState",
         o.metadata->>'notes'            AS "notes",
         o.created_at                    AS "createdAt"
       FROM marketplace.marketplace_logistics_order o
       WHERE o.id = $1 AND o.active = true${extra}`,
      params,
    );
    if (!order) throw new NotFoundException(`Order ${id} not found`);

    const lines = await this.dataSource.query(
      `SELECT
         ol.id, ol.service_id AS "serviceId",
         ol.quantity, ol.unit_price AS "unitPrice",
         ol.subtotal, ol.tax_amount AS "taxAmount", ol.total,
         s.name AS "serviceName"
       FROM marketplace.marketplace_logistics_order_line ol
       LEFT JOIN marketplace.marketplace_logistics_service s ON s.id = ol.service_id
       WHERE ol.order_id = $1
       ORDER BY ol.id`,
      [Number(id)],
    );

    const suborders = await this.dataSource.query(
      `SELECT
         s.id, s.reference_number AS "suborderNumber",
         s.provider_id AS "providerId",
         s.status AS "state", s.total_amount AS "amountTotal",
         s.currency_code AS "currencyCode",
         NULL::timestamptz AS "acceptedAt", NULL::timestamptz AS "completedAt",
         s.provider_notes AS "notes",
         p.trade_name AS "providerName"
       FROM marketplace.marketplace_provider_suborder s
       LEFT JOIN marketplace.marketplace_provider p ON p.id = s.provider_id
       WHERE s.master_order_id = $1 AND s.active = true
       ORDER BY s.id`,
      [Number(id)],
    );

    return { ...order, lines, suborders };
  }

  async getSuborderById(id: string, partnerId: string | number) {
    const [sub] = await this.dataSource.query(
      `SELECT
         s.id, s.reference_number AS "suborderNumber",
         s.master_order_id AS "orderId",
         s.provider_id AS "providerId",
         s.status AS "state", s.total_amount AS "amountTotal",
         s.currency_code AS "currencyCode",
         NULL::timestamptz AS "acceptedAt", NULL::timestamptz AS "completedAt",
         s.provider_notes AS "notes", s.created_at AS "createdAt",
         o.reference_number AS "orderNumber",
         o.client_id AS "clientId",
         o.metadata->>'operationType' AS "operationType"
       FROM marketplace.marketplace_provider_suborder s
       LEFT JOIN marketplace.marketplace_logistics_order o ON o.id = s.master_order_id
       WHERE s.id = $1 AND s.active = true
         AND (s.provider_id = $2
           OR s.provider_id IN (SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $2))`,
      [Number(id), Number(partnerId)],
    );
    if (!sub) throw new NotFoundException(`Suborder ${id} not found`);

    const lines = await this.dataSource.query(
      `SELECT
         ol.id, ol.service_id AS "serviceId",
         ol.quantity, ol.unit_price AS "unitPrice",
         ol.subtotal, ol.total,
         s.name AS "serviceName", s.description AS "serviceDescription"
       FROM marketplace.marketplace_logistics_order_line ol
       LEFT JOIN marketplace.marketplace_logistics_service s ON s.id = ol.service_id
       WHERE ol.order_id = $1
       ORDER BY ol.id`,
      [Number(sub.orderId)],
    );

    return { ...sub, lines };
  }

  async updateSuborderState(
    id: string,
    dto: UpdateSuborderStateDto,
    partnerId: string | number,
  ) {
    const [sub] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_provider_suborder
       WHERE id = $1 AND active = true
         AND (provider_id = $2
           OR provider_id IN (SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $2))`,
      [Number(id), Number(partnerId)],
    );
    if (!sub) throw new NotFoundException('Suborder not found or access denied');

    const transitions: Record<string, string[]> = {
      pending:     ['accepted', 'rejected', 'cancelled'],
      accepted:    ['scheduled', 'in_progress', 'cancelled'],
      scheduled:   ['in_progress', 'cancelled'],
      in_progress: ['completed', 'cancelled'],
    };
    const currentState = sub.status ?? sub.state;
    if (!transitions[currentState]?.includes(dto.state)) {
      throw new BadRequestException(
        `No se puede pasar de '${currentState}' a '${dto.state}'`,
      );
    }

    const extra: string[] = [];
    const params: any[] = [dto.state, Number(id)];

    if (dto.notes !== undefined) {
      params.splice(1, 0, dto.notes);
      extra.push(`provider_notes = $2`);
      // reindex last param
      params[params.length - 1] = Number(id);
    }

    await this.dataSource.query(
      `UPDATE marketplace.marketplace_provider_suborder
       SET status = $1, updated_at = NOW()${extra.length ? ', ' + extra.join(', ') : ''}
       WHERE id = $${params.length}`,
      params,
    );

    // Si todas las subórdenes del pedido master están completadas → completar orden
    if (dto.state === 'completed') {
      const [{ pending_count }] = await this.dataSource.query(
        `SELECT COUNT(*) AS pending_count
         FROM marketplace.marketplace_provider_suborder
         WHERE master_order_id = $1 AND active = true AND status != 'completed'`,
        [Number(sub.master_order_id)],
      );
      if (Number(pending_count) === 0) {
        await this.dataSource.query(
          `UPDATE marketplace.marketplace_logistics_order
           SET status = 'completed', updated_at = NOW() WHERE id = $1`,
          [Number(sub.master_order_id)],
        );
      }
    }

    return this.getSuborderById(id, partnerId);
  }

  async cancelQuotation(id: string, clientPartnerId: string | number) {
    const [q] = await this.dataSource.query(
      `SELECT * FROM marketplace.marketplace_quotation WHERE id = $1 AND client_id = $2 AND active = true`,
      [Number(id), Number(clientPartnerId)],
    );
    if (!q) throw new NotFoundException('Quotation not found');
    if (['accepted', 'cancelled'].includes(q.status)) {
      throw new BadRequestException(`No se puede cancelar una cotización en estado '${q.status}'`);
    }
    await this.dataSource.query(
      `UPDATE marketplace.marketplace_quotation SET status = 'cancelled', updated_at = NOW() WHERE id = $1`,
      [q.id],
    );
    return this.getQuotationById(id);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Orders
  // ────────────────────────────────────────────────────────────────────────────

  async getClientOrders(user: { partner_id: string | number; roles?: string[] }) {
    // La tabla real usa client_id / reference_number / status / total_amount,
    // distinto de la entidad TypeORM, así que consultamos en crudo y mapeamos
    // al shape que espera el frontend (orderNumber/state/amountTotal/...).
    const isStaff = (user.roles ?? []).some(
      (r) => r !== 'public.client' && r !== 'public.registered_unverified',
    );

    const params: any[] = [];
    let whereClause = 'active = true';
    if (!isStaff) {
      params.push(Number(user.partner_id));
      whereClause += ` AND client_id = $1`;
    }

    return this.dataSource.query(
      `SELECT
         id,
         uuid,
         reference_number              AS "orderNumber",
         client_id                     AS "clientPartnerId",
         COALESCE(metadata->>'operationType', 'import') AS "operationType",
         status                        AS "state",
         currency_code                 AS "currencyCode",
         total_amount                  AS "amountTotal",
         COALESCE(metadata->>'paymentState', 'pending')  AS "paymentState",
         metadata->>'notes'            AS "notes",
         created_at                    AS "createdAt"
       FROM marketplace.marketplace_logistics_order
       WHERE ${whereClause}
       ORDER BY created_at DESC`,
      params,
    );
  }

  async getProviderSuborders(partnerId: string | number) {
    return this.dataSource.query(
      `SELECT s.id, s.reference_number AS "suborderNumber", s.master_order_id AS "orderId",
              s.provider_id AS "providerId", s.status AS "state", s.total_amount AS "amountTotal",
              s.currency_code AS "currencyCode", s.created_at AS "createdAt",
              o.reference_number AS "orderNumber"
       FROM marketplace.marketplace_provider_suborder s
       LEFT JOIN marketplace.marketplace_logistics_order o ON o.id = s.master_order_id
       WHERE s.active = true AND (s.provider_id = $1
         OR s.provider_id IN (SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $1))
       ORDER BY s.created_at DESC`,
      [Number(partnerId)],
    );
  }
}
