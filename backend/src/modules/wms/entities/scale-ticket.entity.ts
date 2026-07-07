import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_scale_tickets' })
export class ScaleTicket {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'ticket_number', type: 'varchar', length: 64, unique: true })
  ticketNumber: string;

  @Column({ name: 'case_id', type: 'bigint', nullable: true })
  caseId: number | null;

  @Column({ name: 'reception_id', type: 'bigint', nullable: true })
  receptionId: number | null;

  @Column({ name: 'vehicle_id', type: 'bigint', nullable: true })
  vehicleId: number | null;

  @Column({ name: 'gross_weight_kg', type: 'numeric', precision: 12, scale: 3 })
  grossWeightKg: string;

  @Column({ name: 'tare_kg', type: 'numeric', precision: 12, scale: 3 })
  tareKg: string;

  @Column({ name: 'net_weight_kg', type: 'numeric', precision: 12, scale: 3 })
  netWeightKg: string;

  @Column({ name: 'declared_weight_kg', type: 'numeric', precision: 12, scale: 3, nullable: true })
  declaredWeightKg: string | null;

  @Column({ name: 'difference_pct', type: 'numeric', precision: 6, scale: 3, nullable: true })
  differencePct: string | null;

  @Column({ name: 'tolerance_pct', type: 'numeric', precision: 5, scale: 2, default: '5.0' })
  tolerancePct: string;

  @Column({ name: 'tolerance_exceeded', type: 'boolean', default: false })
  toleranceExceeded: boolean;

  @Column({ name: 'scale_operator_id', type: 'bigint', nullable: true })
  scaleOperatorId: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'evidence_file_id', type: 'bigint', nullable: true })
  evidenceFileId: number | null;

  @Column({ name: 'weighed_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  weighedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
