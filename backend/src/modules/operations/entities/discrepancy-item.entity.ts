import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { DiscrepancyMatrix } from './discrepancy-matrix.entity';
import { DiscrepancyAudit } from './discrepancy-audit.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_discrepancy_item' })
export class DiscrepancyItem {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'matrix_id', type: 'bigint' })
  matrixId: number;

  @ManyToOne(() => DiscrepancyMatrix, m => m.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'matrix_id' })
  matrix: DiscrepancyMatrix;

  @Column({ name: 'field_name', type: 'varchar', length: 128 })
  fieldName: string;

  @Column({ name: 'sidunea_value', type: 'varchar', length: 255, nullable: true })
  siduneaValue: string | null;

  @Column({ name: 'agd_value', type: 'varchar', length: 255, nullable: true })
  agdValue: string | null;

  @Column({ name: 'result_type', type: 'varchar', length: 64 })
  resultType: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  impact: string | null;

  @Column({ name: 'severity_level', type: 'smallint', default: 1 })
  severityLevel: number;

  @Column({ name: 'expected_quantity', type: 'numeric', precision: 15, scale: 4, nullable: true })
  expectedQuantity: number | null;

  @Column({ name: 'observed_quantity', type: 'numeric', precision: 15, scale: 4, nullable: true })
  observedQuantity: number | null;

  @Column({ name: 'expected_weight', type: 'numeric', precision: 15, scale: 4, nullable: true })
  expectedWeight: number | null;

  @Column({ name: 'observed_weight', type: 'numeric', precision: 15, scale: 4, nullable: true })
  observedWeight: number | null;

  @Column({ name: 'action_recommended', type: 'varchar', length: 255, nullable: true })
  actionRecommended: string | null;

  @Column({ name: 'stage_values', type: 'jsonb', default: {} })
  stageValues: Record<string, string>;

  @Column({ name: 'source_document', type: 'varchar', length: 128, nullable: true })
  sourceDocument: string | null;

  @Column({ name: 'responsible_role', type: 'varchar', length: 128, nullable: true })
  responsibleRole: string | null;

  @Column({ name: 'resolution_status', type: 'varchar', length: 64, default: 'Pendiente' })
  resolutionStatus: string;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;

  // Nuevos campos del registro individual
  @Column({ name: 'rule_broken', type: 'varchar', length: 255, nullable: true })
  ruleBroken: string | null;

  @Column({ name: 'probable_cause', type: 'text', nullable: true })
  probableCause: string | null;

  @Column({ name: 'immediate_action', type: 'text', nullable: true })
  immediateAction: string | null;

  @Column({ name: 'approver_name', type: 'varchar', length: 128, nullable: true })
  approverName: string | null;

  @Column({ name: 'deadline_date', type: 'date', nullable: true })
  deadlineDate: string | null;

  @Column({ name: 'evidence_list', type: 'jsonb', default: [] })
  evidenceList: any[];

  @Column({ name: 'checklist_status', type: 'jsonb', default: {} })
  checklistStatus: Record<string, boolean>;

  // Relaciones
  @OneToMany(() => DiscrepancyAudit, (audit) => audit.item)
  auditLog: DiscrepancyAudit[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
