import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_invoice_reference' })
export class InvoiceReference {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'odoo_account_move_id', type: 'bigint' })
  odooAccountMoveId: number;

  @Column({ name: 'invoice_number', type: 'varchar', length: 64, nullable: true })
  invoiceNumber: string | null;

  @Column({ type: 'varchar', length: 32, default: 'draft' })
  status: string;

  @Column({ name: 'payment_state', type: 'varchar', length: 32, default: 'not_paid' })
  paymentState: string;

  @Column({ name: 'amount_total', type: 'numeric', precision: 15, scale: 2, default: 0.00 })
  amountTotal: string;

  @Column({ name: 'amount_residual', type: 'numeric', precision: 15, scale: 2, default: 0.00 })
  amountResidual: string;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
