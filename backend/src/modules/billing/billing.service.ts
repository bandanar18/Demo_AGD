import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceReference } from './entities/invoice-reference.entity';
import { CommissionRule } from './entities/commission-rule.entity';
import { CommissionLine } from './entities/commission-line.entity';
import { PaymentReference } from './entities/payment-reference.entity';
import { Settlement } from './entities/settlement.entity';
import { SettlementLine } from './entities/settlement-line.entity';

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(InvoiceReference) private readonly invoiceRepo: Repository<InvoiceReference>,
    @InjectRepository(CommissionRule) private readonly ruleRepo: Repository<CommissionRule>,
    @InjectRepository(CommissionLine) private readonly lineRepo: Repository<CommissionLine>,
    @InjectRepository(PaymentReference) private readonly paymentRepo: Repository<PaymentReference>,
    @InjectRepository(Settlement) private readonly settlementRepo: Repository<Settlement>,
    @InjectRepository(SettlementLine) private readonly settlementLineRepo: Repository<SettlementLine>,
  ) {}

  async getInvoices(options: { limit?: number; offset?: number } = {}) {
    const { limit = 50, offset = 0 } = options;
    const [invoices, total] = await this.invoiceRepo.findAndCount({
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
    return { invoices, total };
  }

  async getInvoicesByOperation(operationId: number) {
    return this.invoiceRepo
      .createQueryBuilder('i')
      .where('i.import_operation_id = :opId OR i.export_operation_id = :opId', { opId: operationId })
      .orderBy('i.created_at', 'DESC')
      .getMany();
  }

  async getInvoicesByOrder(operationId: number) {
    return this.getInvoicesByOperation(operationId);
  }

  async getInvoiceById(id: number) {
    const invoice = await this.invoiceRepo.findOne({ where: { id } });
    if (!invoice) throw new NotFoundException('Factura no encontrada');
    return invoice;
  }

  async getCommissionRules() {
    return this.ruleRepo.find({ where: { active: true }, order: { priority: 'ASC' } });
  }

  async getCommissionsByOrder(operationId: number) {
    return this.lineRepo
      .createQueryBuilder('cl')
      .innerJoin('marketplace.marketplace_logistics_order_lines', 'ol', 'ol.id = cl.order_line_id')
      .innerJoin('marketplace.marketplace_logistics_orders', 'o', 'o.id = ol.order_id')
      .where('o.import_operation_id = :opId OR o.export_operation_id = :opId', { opId: operationId })
      .andWhere('cl.active = true')
      .getMany();
  }

  async getOrderStatement(operationId: number) {
    const [invoices, commissions] = await Promise.all([
      this.getInvoicesByOrder(operationId),
      this.getCommissionsByOrder(operationId),
    ]);

    const totalInvoiced = invoices.reduce((s, i) => s + parseFloat(i.amountTotal || '0'), 0);
    const totalCommissions = commissions.reduce((s, c) => s + parseFloat(c.commissionAmount || '0'), 0);

    return {
      operationId,
      summary: { totalInvoiced, totalCommissions, currency: 'USD' },
      invoices,
      commissions,
    };
  }

  // ─── Payments ────────────────────────────────────────────────────────────────

  /**
   * Normaliza la entidad a la forma que espera el frontend:
   * los BIGINT de Postgres llegan como string, y los nombres de columna
   * (reference_number, import/export_operation_id) se exponen con alias amigables.
   */
  private mapPayment(p: PaymentReference) {
    const operationId =
      p.importOperationId != null ? Number(p.importOperationId)
      : p.exportOperationId != null ? Number(p.exportOperationId)
      : null;
    return {
      id: Number(p.id),
      paymentRef: p.paymentRef ?? `PAG-${String(p.id).padStart(8, '0')}`,
      partnerId: p.partnerId != null ? Number(p.partnerId) : null,
      invoiceId: p.invoiceId != null ? Number(p.invoiceId) : null,
      operationId,
      importOperationId: p.importOperationId != null ? Number(p.importOperationId) : null,
      exportOperationId: p.exportOperationId != null ? Number(p.exportOperationId) : null,
      amount: p.amount,
      currency: p.currency,
      paymentMethod: p.paymentMethod,
      paymentDate: p.paymentDate,
      status: p.status,
      bankReference: p.referenceNumber,
      referenceNumber: p.referenceNumber,
      receiptUrl: p.receiptUrl ?? null,
      notes: p.notes,
      confirmedBy: p.confirmedBy != null ? Number(p.confirmedBy) : null,
      confirmedAt: p.confirmedAt,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  async getPaymentsByInvoice(invoiceId: number) {
    const payments = await this.paymentRepo.find({
      where: { invoiceId },
      order: { createdAt: 'DESC' },
    });
    return payments.map((p) => this.mapPayment(p));
  }

  async getPaymentsByOperation(operationId: number) {
    const payments = await this.paymentRepo.find({
      where: [{ importOperationId: operationId }, { exportOperationId: operationId }],
      order: { createdAt: 'DESC' },
    });
    return payments.map((p) => this.mapPayment(p));
  }

  async createPayment(dto: {
    invoiceId?: number;
    operationId?: number;
    operationType?: 'import' | 'export';
    importOperationId?: number;
    exportOperationId?: number;
    partnerId?: number;
    paymentMethod?: string;
    referenceNumber?: string;
    bankReference?: string;
    amount: number | string;
    currency?: string;
    paymentDate?: string;
    receiptUrl?: string;
    notes?: string;
  }) {
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('El monto del pago debe ser mayor a cero.');
    }

    let importOperationId = dto.importOperationId ?? null;
    let exportOperationId = dto.exportOperationId ?? null;
    let currency = dto.currency ?? null;

    // Si viene una factura, validarla y heredar moneda + operación vinculada.
    if (dto.invoiceId) {
      const invoice = await this.invoiceRepo.findOne({ where: { id: dto.invoiceId } });
      if (!invoice) throw new NotFoundException('Factura no encontrada');
      if (importOperationId == null && exportOperationId == null) {
        importOperationId = invoice.importOperationId;
        exportOperationId = invoice.exportOperationId;
      }
      currency = currency ?? invoice.currency;
    }

    // Operación genérica (sin factura): resolver tipo import/export.
    if (importOperationId == null && exportOperationId == null && dto.operationId) {
      if (dto.operationType === 'export') exportOperationId = dto.operationId;
      else importOperationId = dto.operationId;
    }

    const referenceNumber = dto.referenceNumber ?? dto.bankReference ?? null;
    // La columna es DATE: normalizar cualquier ISO datetime a YYYY-MM-DD.
    const paymentDate = dto.paymentDate ? String(dto.paymentDate).slice(0, 10) : null;

    const payment = this.paymentRepo.create({
      invoiceId: dto.invoiceId ?? null,
      importOperationId,
      exportOperationId,
      partnerId: dto.partnerId ?? null,
      paymentMethod: dto.paymentMethod ?? 'transfer',
      referenceNumber,
      amount: amount.toFixed(2),
      currency: currency ?? 'USD',
      paymentDate,
      receiptUrl: dto.receiptUrl ?? null,
      notes: dto.notes ?? null,
      status: 'pending',
    });

    let saved = await this.paymentRepo.save(payment);
    // Referencia legible única basada en el id ya generado.
    saved.paymentRef = `PAG-${new Date().getFullYear()}-${String(saved.id).padStart(8, '0')}`;
    saved = await this.paymentRepo.save(saved);

    return this.mapPayment(saved);
  }

  async confirmPayment(paymentId: number, confirmedByUserId?: number | string | null) {
    const payment = await this.paymentRepo.findOne({ where: { id: paymentId } });
    if (!payment) throw new NotFoundException('Pago no encontrado');

    if (payment.status === 'confirmed') {
      // Idempotente: confirmar dos veces no es un error ni duplica la conciliación.
      return this.mapPayment(payment);
    }
    if (payment.status === 'rejected' || payment.status === 'reversed') {
      throw new BadRequestException(`No se puede confirmar un pago en estado "${payment.status}".`);
    }

    payment.status = 'confirmed';
    payment.confirmedBy = confirmedByUserId != null ? Number(confirmedByUserId) : null;
    payment.confirmedAt = new Date();
    const saved = await this.paymentRepo.save(payment);

    // Conciliar la factura: recalcular saldo y estado de pago.
    if (payment.invoiceId) {
      await this.reconcileInvoice(payment.invoiceId);
    }

    return this.mapPayment(saved);
  }

  /**
   * Recalcula amount_residual y payment_state de la factura sumando
   * únicamente los pagos confirmados vinculados a ella.
   */
  private async reconcileInvoice(invoiceId: number) {
    const invoice = await this.invoiceRepo.findOne({ where: { id: invoiceId } });
    if (!invoice) return;

    const raw = await this.paymentRepo
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.amount), 0)', 'sum')
      .where('p.invoice_id = :id', { id: invoiceId })
      .andWhere("p.status = 'confirmed'")
      .getRawOne<{ sum: string }>();

    const totalPaid = Number(raw?.sum ?? 0);
    const total = Number(invoice.amountTotal);
    const residual = Math.max(total - totalPaid, 0);

    invoice.amountResidual = residual.toFixed(2);
    invoice.paymentState =
      residual <= 0.005 ? 'paid'
      : totalPaid > 0 ? 'partial'
      : 'not_paid';

    await this.invoiceRepo.save(invoice);
  }

  // ─── Settlements ────────────────────────────────────────────────────────────

  async getSettlements(options: { providerId?: number; status?: string; limit?: number; offset?: number } = {}) {
    const { providerId, status, limit = 50, offset = 0 } = options;
    const where: Record<string, any> = {};
    if (providerId) where.providerId = providerId;
    if (status) where.status = status;
    const [settlements, total] = await this.settlementRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
    return { settlements, total };
  }

  async getSettlementById(id: number) {
    const settlement = await this.settlementRepo.findOne({ where: { id } });
    if (!settlement) throw new NotFoundException('Liquidación no encontrada');
    const lines = await this.settlementLineRepo.find({
      where: { settlementId: id },
      order: { createdAt: 'ASC' },
    });
    return { ...settlement, lines };
  }

  async createSettlement(dto: {
    providerId: number;
    periodStart: string;
    periodEnd: string;
    currency?: string;
    notes?: string;
    createdBy?: number;
    lines?: Array<{ description: string; lineType?: string; quantity?: number; unitPrice: number }>;
  }) {
    const year = new Date().getFullYear();
    const seq = String(Date.now()).slice(-8);
    const settlementNumber = `LIQ-${year}-${seq}`;

    const lines = dto.lines ?? [];
    const totalRevenue = lines
      .filter(l => l.lineType !== 'commission' && l.lineType !== 'deduction')
      .reduce((s, l) => s + (l.quantity ?? 1) * l.unitPrice, 0);
    const totalCommissions = lines
      .filter(l => l.lineType === 'commission')
      .reduce((s, l) => s + (l.quantity ?? 1) * l.unitPrice, 0);
    const totalAdjustments = lines
      .filter(l => l.lineType === 'adjustment')
      .reduce((s, l) => s + (l.quantity ?? 1) * l.unitPrice, 0);
    const deductions = lines
      .filter(l => l.lineType === 'deduction')
      .reduce((s, l) => s + (l.quantity ?? 1) * l.unitPrice, 0);
    const totalNet = totalRevenue - totalCommissions - deductions + totalAdjustments;

    const settlement = this.settlementRepo.create({
      settlementNumber,
      providerId: dto.providerId,
      periodStart: dto.periodStart,
      periodEnd: dto.periodEnd,
      currency: dto.currency ?? 'USD',
      notes: dto.notes ?? null,
      createdBy: dto.createdBy ?? null,
      totalRevenue: String(totalRevenue),
      totalCommissions: String(totalCommissions),
      totalAdjustments: String(totalAdjustments),
      totalNet: String(totalNet),
      status: 'draft',
    });
    const saved = await this.settlementRepo.save(settlement);

    if (lines.length > 0) {
      const lineEntities = lines.map(l => this.settlementLineRepo.create({
        settlementId: saved.id,
        description: l.description,
        lineType: l.lineType ?? 'service',
        quantity: String(l.quantity ?? 1),
        unitPrice: String(l.unitPrice),
        total: String((l.quantity ?? 1) * l.unitPrice),
      }));
      await this.settlementLineRepo.save(lineEntities);
    }

    return this.getSettlementById(saved.id);
  }

  async updateSettlementStatus(id: number, status: string, userId?: number) {
    const settlement = await this.settlementRepo.findOne({ where: { id } });
    if (!settlement) throw new NotFoundException('Liquidación no encontrada');

    const allowed: Record<string, string[]> = {
      draft: ['submitted', 'cancelled'],
      submitted: ['approved', 'cancelled', 'draft'],
      approved: ['paid', 'cancelled'],
    };
    if (!allowed[settlement.status]?.includes(status)) {
      throw new BadRequestException(`No se puede cambiar de ${settlement.status} a ${status}`);
    }

    settlement.status = status;
    if (status === 'approved') {
      settlement.approvedBy = userId ?? null;
      settlement.approvedAt = new Date();
    }
    if (status === 'paid') {
      settlement.paidAt = new Date();
    }
    return this.settlementRepo.save(settlement);
  }
}
