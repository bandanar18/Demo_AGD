import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ResPartner } from '../../users/entities/res-partner.entity';
import { ProviderProfile } from './provider-profile.entity';

export type ProviderType =
  | 'agd' | 'carrier' | 'customs_agent' | 'consolidator'
  | 'shipping_line' | 'port_operator' | 'insurer' | 'inspection' | 'complementary';

export type ProviderStatus = 'pending' | 'verified' | 'suspended' | 'rejected' | 'inactive';

@Entity({ schema: 'marketplace', name: 'marketplace_provider' })
export class Provider {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'bigint', name: 'partner_id', nullable: true })
  partnerId!: string | null;

  @ManyToOne(() => ResPartner, { nullable: true, eager: true })
  @JoinColumn({ name: 'partner_id' })
  partner?: ResPartner | null;

  @Column({ type: 'varchar', length: 40, name: 'provider_type' })
  providerType!: ProviderType;

  @Column({ type: 'varchar', length: 255, name: 'legal_name' })
  legalName!: string;

  @Column({ type: 'varchar', length: 255, name: 'trade_name', nullable: true })
  tradeName!: string | null;

  @Column({ type: 'varchar', length: 64, name: 'tax_id', nullable: true })
  taxId!: string | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  slug!: string;

  @Column({ type: 'varchar', length: 24, default: 'pending' })
  status!: ProviderStatus;

  @Column({ type: 'numeric', precision: 3, scale: 2, name: 'rating_average', default: 0 })
  ratingAverage!: string;

  @Column({ type: 'integer', name: 'rating_count', default: 0 })
  ratingCount!: number;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;

  @OneToOne(() => ProviderProfile, (p) => p.provider, { nullable: true })
  profile?: ProviderProfile | null;
}
