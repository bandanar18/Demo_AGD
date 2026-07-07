import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_reception_act' })
export class ReceptionAct {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @Column({ name: 'import_operation_id', type: 'bigint' })
  importOperationId: string;

  @Column({ name: 'appointment_id', type: 'bigint', nullable: true })
  appointmentId: string | null;

  @Column({ name: 'act_number', type: 'varchar', length: 64, unique: true })
  actNumber: string;

  @Column({ name: 'gross_weight_kg', type: 'numeric', precision: 14, scale: 3 })
  grossWeightKg: string;

  @Column({ name: 'tare_weight_kg', type: 'numeric', precision: 14, scale: 3 })
  tareWeightKg: string;

  // Generated columns mapped as read-only
  @Column({ name: 'net_weight_kg', type: 'numeric', precision: 14, scale: 3, insert: false, update: false })
  netWeightKg: string;

  @Column({ name: 'declared_weight_kg', type: 'numeric', precision: 14, scale: 3, nullable: true })
  declaredWeightKg: string | null;

  @Column({ name: 'weight_difference_kg', type: 'numeric', precision: 14, scale: 3, insert: false, update: false })
  weightDifferenceKg: string;

  @Column({ type: 'varchar', length: 32, default: 'draft' })
  status: string;

  @Column({ name: 'recorded_by', type: 'bigint', nullable: true })
  recordedBy: string | null;

  @Column({ type: 'text', nullable: true })
  observations: string | null;
}
