import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, JoinColumn,
} from 'typeorm';
import { LogisticsCart } from './cart.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_logistics_cart_line' })
export class LogisticsCartLine {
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

  @Column({ name: 'cart_id', type: 'bigint' })
  cartId!: string;

  @ManyToOne(() => LogisticsCart, (cart) => cart.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cart_id' })
  cart!: LogisticsCart;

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

  @Column({ name: 'metadata', type: 'jsonb', default: '{}' })
  metadata!: Record<string, unknown>;
}
