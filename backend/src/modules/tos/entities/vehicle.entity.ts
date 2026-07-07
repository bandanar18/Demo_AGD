import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_vehicle' })
export class Vehicle {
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

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @Column({ name: 'provider_id', type: 'bigint' })
  providerId: number;

  @Column({ name: 'plate_number', type: 'varchar', length: 32, unique: true })
  plateNumber: string;

  @Column({ name: 'vehicle_type', type: 'varchar', length: 64 })
  vehicleType: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  brand: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  model: string | null;

  @Column({ type: 'integer', nullable: true })
  year: number | null;

  @Column({ name: 'max_weight_kg', type: 'numeric', precision: 10, scale: 2, nullable: true })
  maxWeightKg: string | null;

  @Column({ type: 'varchar', length: 32, default: 'available' })
  status: string;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;
}
