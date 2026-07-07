import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_sidunea_status_log' })
export class SiduneaStatusLog {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  referenceId: number | null;

  @Column({ name: 'status_type', type: 'varchar', length: 50 })
  statusType: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  canal: string | null; // verde | amarillo | rojo

  @Column({ name: 'dua_number', type: 'varchar', length: 100, nullable: true })
  duaNumber: string | null;

  @Column({ type: 'jsonb', default: '{}' })
  payload: Record<string, any>;

  @Column({ name: 'is_official', type: 'boolean', default: false })
  isOfficial: boolean;

  @Column({ name: 'recorded_by', type: 'bigint', nullable: true })
  recordedBy: number | null;

  @Column({ name: 'occurred_at', type: 'timestamptz', default: () => 'NOW()' })
  occurredAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
