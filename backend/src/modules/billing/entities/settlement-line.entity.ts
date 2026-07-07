import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_settlement_line' })
export class SettlementLine {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'settlement_id', type: 'bigint' })
  settlementId: number;

  @Column({ type: 'varchar', length: 255 })
  description: string;

  @Column({ name: 'line_type', type: 'varchar', length: 32, default: 'service' })
  lineType: string;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 1 })
  quantity: string;

  @Column({ name: 'unit_price', type: 'numeric', precision: 15, scale: 2, default: 0 })
  unitPrice: string;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  total: string;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  referenceId: number | null;

  @Column({ name: 'reference_type', type: 'varchar', length: 50, nullable: true })
  referenceType: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
