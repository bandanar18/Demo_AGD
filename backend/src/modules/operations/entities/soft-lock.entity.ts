import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_soft_locks' })
export class SoftLock {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'case_id', type: 'bigint' })
  caseId: number;

  @Column({ type: 'varchar', length: 32 })
  status: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  severity: string | null;

  @Column({ name: 'source_module', type: 'varchar', length: 64, nullable: true })
  sourceModule: string | null;

  @Column({ name: 'source_entity_id', type: 'bigint', nullable: true })
  sourceEntityId: number | null;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: number | null;

  @Column({ name: 'release_requested_at', type: 'timestamptz', nullable: true })
  releaseRequestedAt: Date | null;

  @Column({ name: 'release_requested_by', type: 'bigint', nullable: true })
  releaseRequestedBy: number | null;

  @Column({ name: 'release_justification', type: 'text', nullable: true })
  releaseJustification: string | null;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;

  @Column({ name: 'resolved_by', type: 'bigint', nullable: true })
  resolvedBy: number | null;

  @Column({ name: 'resolution_notes', type: 'text', nullable: true })
  resolutionNotes: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
