import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_agd_location' })
export class AgdLocation {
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

  @Column({ name: 'zone_id', type: 'bigint' })
  zoneId: number;

  @Column({ name: 'parent_id', type: 'bigint', nullable: true })
  parentId: number | null;

  @Column({ type: 'varchar', length: 64 })
  code: string;

  @Column({ type: 'varchar', length: 128 })
  name: string;

  @Column({ name: 'location_type', type: 'varchar', length: 32 })
  locationType: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  barcode: string | null;

  @Column({ name: 'capacity_value', type: 'numeric', precision: 12, scale: 2, nullable: true })
  capacityValue: string | null;

  @Column({ name: 'capacity_uom', type: 'varchar', length: 16, nullable: true })
  capacityUom: string | null;

  @Column({ type: 'boolean', default: false })
  occupied: boolean;
}
