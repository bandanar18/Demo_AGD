import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { QuotationLine } from './quotation-line.entity';

export type QuotationState =
  | 'draft' | 'requested' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'cancelled';

export type OperationType =
  | 'import' | 'export' | 'transit' | 'reexport' | 'bonded_storage';

@Entity({ schema: 'marketplace', name: 'marketplace_quotation' })
export class Quotation {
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

  @Column({ name: 'quotation_number', type: 'varchar', length: 64, unique: true })
  quotationNumber!: string;

  @Index()
  @Column({ name: 'client_partner_id', type: 'bigint' })
  clientPartnerId!: string;

  @Column({ name: 'operation_type', type: 'varchar', length: 24 })
  operationType!: OperationType;

  @Column({ name: 'currency_code', type: 'char', length: 3, default: 'USD' })
  currencyCode!: string;

  @Column({ name: 'state', type: 'varchar', length: 24, default: 'draft' })
  state!: QuotationState;

  @Column({ name: 'valid_until', type: 'timestamptz', nullable: true })
  validUntil!: Date | null;

  @Column({ name: 'amount_untaxed', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountUntaxed!: string;

  @Column({ name: 'amount_tax', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountTax!: string;

  @Column({ name: 'amount_total', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountTotal!: string;

  @Column({ name: 'cargo_summary', type: 'jsonb', default: '{}' })
  cargoSummary!: Record<string, unknown>;

  @Column({ name: 'origin', type: 'jsonb', default: '{}' })
  origin!: Record<string, unknown>;

  @Column({ name: 'destination', type: 'jsonb', default: '{}' })
  destination!: Record<string, unknown>;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @OneToMany(() => QuotationLine, (line) => line.quotation, { cascade: true })
  lines!: QuotationLine[];
}
