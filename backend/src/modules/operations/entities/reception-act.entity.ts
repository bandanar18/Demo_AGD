import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_reception_act' })
export class ReceptionAct {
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

  @Column({ name: 'act_number', type: 'varchar', length: 64, unique: true })
  actNumber: string;

  // Columnas originales migración 021 (import_operation_id fue NOT NULL, ahora nullable por migración 026)
  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'appointment_id', type: 'bigint', nullable: true })
  appointmentId: number | null;

  // Pesos originales de la DB (net_weight_kg y weight_difference_kg son GENERATED en DB — no se insertan)
  @Column({ name: 'gross_weight_kg', type: 'numeric', precision: 14, scale: 3, nullable: true })
  grossWeightKg: string | null;

  @Column({ name: 'tare_weight_kg', type: 'numeric', precision: 14, scale: 3, nullable: true })
  tareWeightKg: string | null;

  @Column({ name: 'declared_weight_kg', type: 'numeric', precision: 14, scale: 3, nullable: true })
  declaredWeightKg: string | null;

  @Column({ name: 'status', type: 'varchar', length: 32, default: 'draft' })
  status: string;

  @Column({ name: 'recorded_by', type: 'bigint', nullable: true })
  recordedBy: number | null;

  @Column({ type: 'text', nullable: true })
  observations: string | null;

  // Columnas ampliadas añadidas en migración 026
  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'agd_profile_id', type: 'bigint', nullable: true })
  agdProfileId: number | null;

  @Column({ name: 'carrier_provider_id', type: 'bigint', nullable: true })
  carrierProviderId: number | null;

  @Column({ name: 'seal_number', type: 'varchar', length: 128, nullable: true })
  sealNumber: string | null;

  @Column({ name: 'seal_status', type: 'varchar', length: 32, nullable: true })
  sealStatus: string | null;

  @Column({ name: 'declared_packages', type: 'int', nullable: true })
  declaredPackages: number | null;

  @Column({ name: 'received_packages', type: 'int', nullable: true })
  receivedPackages: number | null;

  @Column({ name: 'received_weight_kg', type: 'numeric', precision: 14, scale: 3, nullable: true })
  receivedWeightKg: string | null;

  @Column({ name: 'condition_status', type: 'varchar', length: 32, nullable: true })
  conditionStatus: string | null;

  @Column({ name: 'initial_location_id', type: 'bigint', nullable: true })
  initialLocationId: number | null;

  @Column({ name: 'responsible_user_id', type: 'bigint', nullable: true })
  responsibleUserId: number | null;

  @Column({ name: 'received_at', type: 'timestamptz', nullable: true })
  receivedAt: Date | null;

  @Column({ name: 'bl_reference_id', type: 'bigint', nullable: true })
  blReferenceId: number | null;

  @Column({ name: 'container_reference_id', type: 'bigint', nullable: true })
  containerReferenceId: number | null;
}
