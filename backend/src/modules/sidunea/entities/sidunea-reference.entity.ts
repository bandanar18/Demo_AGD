import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_sidunea_reference' })
export class SiduneaReference {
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

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'reference_type', type: 'varchar', length: 32 })
  referenceType: string;

  @Column({ name: 'reference_number', type: 'varchar', length: 128, nullable: true })
  referenceNumber: string | null;

  @Column({ name: 'status_code', type: 'varchar', length: 64 })
  statusCode: string;

  @Column({ name: 'source_description', type: 'varchar', length: 255, default: 'Registro manual o evidencia documental' })
  sourceDescription: string;

  @Column({ name: 'recorded_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  recordedAt: Date;

  @Column({ name: 'recorded_by', type: 'bigint', nullable: true })
  recordedBy: number | null;

  @Column({ name: 'evidence_attachment_id', type: 'bigint', nullable: true })
  evidenceAttachmentId: number | null;

  @Column({ type: 'jsonb', default: '{}' })
  payload: Record<string, any>;

  @Column({ name: 'is_official', type: 'boolean', default: false })
  isOfficial: boolean;
}
