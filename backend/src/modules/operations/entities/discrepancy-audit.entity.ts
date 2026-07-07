import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { DiscrepancyItem } from './discrepancy-item.entity';

@Entity({ name: 'marketplace_discrepancy_audit', schema: 'marketplace' })
export class DiscrepancyAudit {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ name: 'item_id', type: 'bigint' })
  itemId: number;

  @ManyToOne(() => DiscrepancyItem, (item) => item.auditLog, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'item_id' })
  item: DiscrepancyItem;

  @Column({ name: 'modified_by', type: 'varchar', length: 128 })
  modifiedBy: string;

  @Column({ name: 'modification_reason', type: 'text', nullable: true })
  modificationReason: string | null;

  @Column({ name: 'old_value', type: 'jsonb', nullable: true })
  oldValue: Record<string, any> | null;

  @Column({ name: 'new_value', type: 'jsonb', nullable: true })
  newValue: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
