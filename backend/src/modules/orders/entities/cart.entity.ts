import {
  Column, CreateDateColumn, DeleteDateColumn, Entity,
  Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { LogisticsCartLine } from './cart-line.entity';

export type CartState = 'open' | 'converted' | 'abandoned' | 'expired';

@Entity({ schema: 'marketplace', name: 'marketplace_logistics_cart' })
export class LogisticsCart {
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

  @Index()
  @Column({ name: 'client_partner_id', type: 'bigint' })
  clientPartnerId!: string;

  @Column({ name: 'session_token', type: 'uuid', generated: 'uuid', unique: true })
  sessionToken!: string;

  @Column({ name: 'currency_code', type: 'char', length: 3, default: 'USD' })
  currencyCode!: string;

  @Column({ name: 'state', type: 'varchar', length: 24, default: 'open' })
  state!: CartState;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @OneToMany(() => LogisticsCartLine, (line) => line.cart, { cascade: true })
  lines!: LogisticsCartLine[];
}
