import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_agd_zone' })
export class AgdZone {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: number | null;

  @Column({ name: 'updated_by', type: 'bigint', nullable: true })
  updatedBy: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null;

  // Columna original migración 020 (NOT NULL en DB, se usa como clave de proveedor)
  @Column({ name: 'provider_id', type: 'bigint', nullable: true })
  providerId: number | null;

  // Alias añadido en migración 026 (backfill = provider_id)
  @Column({ name: 'agd_profile_id', type: 'bigint', nullable: true })
  agdProfileId: number | null;

  @Column({ type: 'varchar', length: 32 })
  code: string;

  @Column({ type: 'varchar', length: 128 })
  name: string;

  @Column({ name: 'zone_type', type: 'varchar', length: 64 })
  zoneType: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'capacity_value', type: 'numeric', precision: 12, scale: 2, nullable: true })
  capacityValue: string | null;

  @Column({ name: 'capacity_uom', type: 'varchar', length: 16, nullable: true })
  capacityUom: string | null;

  @Column({ name: 'operational_restrictions', type: 'jsonb', default: '{}' })
  operationalRestrictions: Record<string, any>;
}
