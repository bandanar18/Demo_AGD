import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_tos_appointment' })
export class TosAppointment {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @Column({ name: 'slot_id', type: 'bigint' })
  slotId: number;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'vehicle_id', type: 'bigint' })
  vehicleId: number;

  @Column({ name: 'driver_id', type: 'bigint' })
  driverId: number;

  @Column({ type: 'varchar', length: 32, default: 'scheduled' })
  status: string;

  @Column({ name: 'qr_token', type: 'uuid', default: () => 'gen_random_uuid()' })
  qrToken: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
