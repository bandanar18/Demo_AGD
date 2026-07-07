import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Quotation } from './quotation.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_quotation_line' })
export class QuotationLine {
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

  @Column({ name: 'quotation_id', type: 'bigint' })
  quotationId!: string;

  @ManyToOne(() => Quotation, (q) => q.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quotation_id' })
  quotation!: Quotation;

  @Column({ name: 'service_id', type: 'bigint' })
  serviceId!: string;

  @Column({ name: 'provider_id', type: 'bigint' })
  providerId!: string;

  @Column({ name: 'quantity', type: 'numeric', precision: 18, scale: 4, default: '1' })
  quantity!: string;

  @Column({ name: 'uom_id', type: 'bigint', nullable: true })
  uomId!: string | null;

  @Column({ name: 'unit_price', type: 'numeric', precision: 18, scale: 4, default: '0' })
  unitPrice!: string;

  @Column({ name: 'discount', type: 'numeric', precision: 8, scale: 4, default: '0' })
  discount!: string;

  @Column({ name: 'tax_amount', type: 'numeric', precision: 18, scale: 2, default: '0' })
  taxAmount!: string;

  @Column({ name: 'subtotal', type: 'numeric', precision: 18, scale: 2, default: '0' })
  subtotal!: string;

  @Column({ name: 'conditions', type: 'jsonb', default: '{}' })
  conditions!: Record<string, unknown>;
}
