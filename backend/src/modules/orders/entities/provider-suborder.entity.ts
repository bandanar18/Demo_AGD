import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { LogisticsOrder } from './logistics-order.entity';

export type SuborderState =
  | 'pending' | 'accepted' | 'scheduled' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';

@Entity({ schema: 'marketplace', name: 'marketplace_provider_suborder' })
export class ProviderSuborder {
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

  @Column({ name: 'suborder_number', type: 'varchar', length: 64, unique: true })
  suborderNumber!: string;

  @Column({ name: 'order_id', type: 'bigint' })
  orderId!: string;

  @ManyToOne(() => LogisticsOrder, (o) => o.suborders, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order!: LogisticsOrder;

  @Column({ name: 'provider_id', type: 'bigint' })
  providerId!: string;

  @Column({ name: 'state', type: 'varchar', length: 24, default: 'pending' })
  state!: SuborderState;

  @Column({ name: 'amount_total', type: 'numeric', precision: 18, scale: 2, default: '0' })
  amountTotal!: string;

  @Column({ name: 'accepted_at', type: 'timestamptz', nullable: true })
  acceptedAt!: Date | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;
}
