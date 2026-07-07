import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LogisticsService } from './logistics-service.entity';

export type RequirementType = 'document' | 'data' | 'permit' | 'equipment' | 'condition';

@Entity({ schema: 'marketplace', name: 'marketplace_service_requirement' })
export class ServiceRequirement {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'uuid', unique: true })
  uuid: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'bigint', nullable: true })
  updatedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @Column({ name: 'service_id', type: 'bigint' })
  serviceId: string;

  @ManyToOne(() => LogisticsService, (service) => service.requirements, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_id' })
  service: LogisticsService;

  @Column({ name: 'requirement_type', type: 'varchar', length: 32 })
  requirementType: RequirementType;

  @Column({ type: 'varchar', length: 64 })
  code: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  mandatory: boolean;

  @Column({ name: 'validation_rule', type: 'jsonb', default: {} })
  validationRule: Record<string, any>;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;
}
