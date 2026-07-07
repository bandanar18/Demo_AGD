import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { LogisticsOrderLine } from './logistics-order-line.entity';
import { ProviderSuborder } from './provider-suborder.entity';

export type OrderState =
  | 'draft' | 'confirmed' | 'in_progress' | 'observed' | 'completed' | 'cancelled';

@Entity({ schema: 'marketplace', name: 'marketplace_logistics_order' })
export class LogisticsOrder {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', generated: 'uuid', unique: true })
  uuid!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy!: string | null;

  @Column({ name: 'updated_by', type: 'bigint', nullable: true })
  updatedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @Column({ name: 'order_number', type: 'varchar', length: 64, unique: true })
  orderNumber!: string;

  @Index()
  @Column({ name: 'client_partner_id', type: 'bigint' })
  clientPartnerId!: string;

  @Column({ name: 'quotation_id', type: 'bigint', nullable: true })
  quotationId!: string | null;

  @Column({ name: 'odoo_sale_order_id', type: 'bigint', nullable: true })
  odooSaleOrderId!: string | null;

  @Column({ name: 'operation_type', type: 'varchar', length: 24 })
  operationType!: string;

  @Column({ name: 'state', type: 'varchar', length: 24, default: 'draft' })
  state!: OrderState;

  @Column({ name: 'currency_code', type: 'char', length: 3, default: 'USD' })
  currencyCode!: string;

  @Column({ name: 'amount_untaxed', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountUntaxed!: string;

  @Column({ name: 'amount_tax', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountTax!: string;

  @Column({ name: 'amount_total', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountTotal!: string;

  @Column({ name: 'payment_state', type: 'varchar', length: 24, default: 'pending' })
  paymentState!: string;

  @Column({ name: 'service_address', type: 'jsonb', default: '{}' })
  serviceAddress!: Record<string, unknown>;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @OneToMany(() => LogisticsOrderLine, (line) => line.order, { cascade: true })
  lines!: LogisticsOrderLine[];

  @OneToMany(() => ProviderSuborder, (sub) => sub.order, { cascade: true })
  suborders!: ProviderSuborder[];
}
