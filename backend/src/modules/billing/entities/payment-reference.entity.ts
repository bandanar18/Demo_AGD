import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

/**
 * PaymentReference — Registro de pagos vinculados a facturas/órdenes.
 * Tabla: marketplace.marketplace_payment_reference
 * Migración: 033_payment_reference.sql
 */
@Entity({ schema: 'marketplace', name: 'marketplace_payment_reference' })
export class PaymentReference {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ name: 'payment_ref', type: 'varchar', length: 40, nullable: true })
  paymentRef: string | null; // Referencia legible: PAG-YYYY-XXXXXXXX

  @Column({ name: 'invoice_id', type: 'bigint', nullable: true })
  invoiceId: number | null;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'partner_id', type: 'bigint', nullable: true })
  partnerId: number | null;

  @Column({ name: 'payment_method', type: 'varchar', length: 50, default: 'transfer' })
  paymentMethod: string; // transfer | cash | check | crypto

  @Column({ name: 'reference_number', type: 'varchar', length: 100, nullable: true })
  referenceNumber: string | null; // Número de transferencia, cheque, etc.

  @Column({ name: 'amount', type: 'numeric', precision: 15, scale: 2 })
  amount: string;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency: string;

  @Column({ name: 'payment_date', type: 'date', nullable: true })
  paymentDate: string | null;

  @Column({ type: 'varchar', length: 30, default: 'pending' })
  status: string; // pending | confirmed | rejected | reversed

  @Column({ name: 'receipt_url', type: 'varchar', length: 500, nullable: true })
  receiptUrl: string | null; // Comprobante adjunto (opcional)

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'confirmed_by', type: 'bigint', nullable: true })
  confirmedBy: number | null;

  @Column({ name: 'confirmed_at', type: 'timestamptz', nullable: true })
  confirmedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
