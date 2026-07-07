import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_vessel' })
export class Vessel {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ name: 'provider_id', type: 'bigint', nullable: true })
  providerId: number | null;

  @Column({ name: 'imo_number', type: 'varchar', length: 20, nullable: true, unique: true })
  imoNumber: string | null;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ name: 'vessel_type', type: 'varchar', length: 50, default: 'container' })
  vesselType: string;

  @Column({ name: 'flag_country', type: 'varchar', length: 3, nullable: true })
  flagCountry: string | null;

  @Column({ name: 'gross_tonnage', type: 'numeric', precision: 12, scale: 2, nullable: true })
  grossTonnage: string | null;

  @Column({ name: 'net_tonnage', type: 'numeric', precision: 12, scale: 2, nullable: true })
  netTonnage: string | null;

  @Column({ name: 'year_built', type: 'smallint', nullable: true })
  yearBuilt: number | null;

  @Column({ name: 'operator_name', type: 'varchar', length: 200, nullable: true })
  operatorName: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
