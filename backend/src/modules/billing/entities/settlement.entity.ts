import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_settlement' })
export class Settlement {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'settlement_number', type: 'varchar', length: 64, unique: true })
  settlementNumber: string;

  @Column({ name: 'provider_id', type: 'bigint' })
  providerId: number;

  @Column({ name: 'period_start', type: 'date' })
  periodStart: string;

  @Column({ name: 'period_end', type: 'date' })
  periodEnd: string;

  @Column({ name: 'total_revenue', type: 'numeric', precision: 15, scale: 2, default: 0 })
  totalRevenue: string;

  @Column({ name: 'total_commissions', type: 'numeric', precision: 15, scale: 2, default: 0 })
  totalCommissions: string;

  @Column({ name: 'total_adjustments', type: 'numeric', precision: 15, scale: 2, default: 0 })
  totalAdjustments: string;

  @Column({ name: 'total_net', type: 'numeric', precision: 15, scale: 2, default: 0 })
  totalNet: string;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency: string;

  @Column({ type: 'varchar', length: 32, default: 'draft' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: number | null;

  @Column({ name: 'approved_by', type: 'bigint', nullable: true })
  approvedBy: number | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
