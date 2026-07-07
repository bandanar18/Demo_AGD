import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type AuditResult = 'success' | 'denied' | 'error' | 'partial';

@Entity({ schema: 'marketplace', name: 'marketplace_audit_log' })
export class MarketplaceAuditLog {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', generated: 'uuid', unique: true })
  uuid!: string;

  @Column({ name: 'event_type', type: 'varchar', length: 64 })
  eventType!: string;

  @Column({ name: 'entity_schema', type: 'varchar', length: 64 })
  entitySchema!: string;

  @Column({ name: 'entity_table', type: 'varchar', length: 128 })
  entityTable!: string;

  @Index()
  @Column({ name: 'entity_id', type: 'bigint', nullable: true })
  entityId!: string | null;

  @Index()
  @Column({ name: 'actor_user_id', type: 'bigint', nullable: true })
  actorUserId!: string | null;

  @CreateDateColumn({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;

  @Column({ name: 'ip_address', type: 'inet', nullable: true })
  ipAddress!: string | null;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent!: string | null;

  @Column({ name: 'old_values', type: 'jsonb', nullable: true })
  oldValues!: Record<string, unknown> | null;

  @Column({ name: 'new_values', type: 'jsonb', nullable: true })
  newValues!: Record<string, unknown> | null;

  @Index()
  @Column({ name: 'correlation_id', type: 'uuid', nullable: true })
  correlationId!: string | null;
}
