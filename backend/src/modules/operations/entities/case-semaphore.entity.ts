import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_case_semaphores' })
export class CaseSemaphore {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'case_id', type: 'bigint' })
  caseId: number;

  @Column({ length: 16 })
  status: string;

  @Column({ type: 'jsonb', default: '[]' })
  reasons: any[];

  @Column({ type: 'jsonb', default: '[]' })
  recommendations: any[];

  @Column({ name: 'gate_out_ready', default: false })
  gateOutReady: boolean;

  @Column({ name: 'last_audit_run_id', type: 'bigint', nullable: true })
  lastAuditRunId: number | null;

  @Column({ name: 'evaluated_by', type: 'bigint', nullable: true })
  evaluatedBy: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
