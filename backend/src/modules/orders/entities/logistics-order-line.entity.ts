import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { LogisticsOrder } from './logistics-order.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_logistics_order_line' })
export class LogisticsOrderLine {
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

  @Column({ name: 'order_id', type: 'bigint' })
  orderId!: string;

  @ManyToOne(() => LogisticsOrder, (o) => o.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order!: LogisticsOrder;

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

  @Column({ name: 'subtotal', type: 'numeric', precision: 18, scale: 2, default: '0' })
  subtotal!: string;

  @Column({ name: 'state', type: 'varchar', length: 24, default: 'pending' })
  state!: string;

  @Column({ name: 'service_window_start', type: 'timestamptz', nullable: true })
  serviceWindowStart!: Date | null;

  @Column({ name: 'service_window_end', type: 'timestamptz', nullable: true })
  serviceWindowEnd!: Date | null;

  @Column({ name: 'execution_data', type: 'jsonb', default: '{}' })
  executionData!: Record<string, unknown>;
}
