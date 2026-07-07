import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LogisticsService } from './logistics-service.entity';
import { Uom } from './uom.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_service_rate' })
export class ServiceRate {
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

  @ManyToOne(() => LogisticsService, (service) => service.rates, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_id' })
  service: LogisticsService;

  @Column({ name: 'pricelist_id', type: 'bigint', nullable: true })
  pricelistId: string | null;

  @Column({ name: 'uom_id', type: 'bigint', nullable: true })
  uomId: string | null;

  @ManyToOne(() => Uom, { nullable: true })
  @JoinColumn({ name: 'uom_id' })
  uom: Uom | null;

  @Column({ name: 'currency_code', type: 'char', length: 3, default: 'USD' })
  currencyCode: string;

  @Column({ type: 'numeric', precision: 18, scale: 4, default: 0 })
  price: string;

  @Column({ name: 'min_quantity', type: 'numeric', precision: 18, scale: 4, default: 0 })
  minQuantity: string;

  @Column({ name: 'valid_from', type: 'date', nullable: true })
  validFrom: string | null;

  @Column({ name: 'valid_to', type: 'date', nullable: true })
  validTo: string | null;

  @Column({ name: 'rate_conditions', type: 'jsonb', default: {} })
  rateConditions: Record<string, any>;
}
