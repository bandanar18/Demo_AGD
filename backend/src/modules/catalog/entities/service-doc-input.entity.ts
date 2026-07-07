import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LogisticsService } from './logistics-service.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_service_doc_input' })
export class ServiceDocInput {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'uuid', unique: true })
  uuid: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @Column({ name: 'service_id', type: 'bigint' })
  serviceId: string;

  @ManyToOne(() => LogisticsService, (service) => service.docInputs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_id' })
  service: LogisticsService;

  @Column({ name: 'type_key', type: 'varchar', length: 64 })
  typeKey: string;

  @Column({ type: 'varchar', length: 255 })
  label: string;

  @Column({ type: 'boolean', default: true })
  required: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;
}
