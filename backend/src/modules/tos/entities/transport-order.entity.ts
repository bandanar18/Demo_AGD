import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_transport_order' })
export class TransportOrder {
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

  @Column({ name: 'transport_order_number', type: 'varchar', length: 64, unique: true })
  transportOrderNumber: string;

  @Column({ name: 'logistics_order_id', type: 'bigint', nullable: true })
  logisticsOrderId: number | null;

  @Column({ name: 'carrier_provider_id', type: 'bigint', nullable: true })
  carrierProviderId: number | null;

  @Column({ name: 'vehicle_id', type: 'bigint', nullable: true })
  vehicleId: number | null;

  @Column({ name: 'driver_id', type: 'bigint', nullable: true })
  driverId: number | null;

  @Column({ type: 'jsonb', default: '{}' })
  origin: Record<string, any>;

  @Column({ type: 'jsonb', default: '{}' })
  destination: Record<string, any>;

  @Column({ name: 'cargo_details', type: 'jsonb', default: '{}' })
  cargoDetails: Record<string, any>;

  @Column({ name: 'scheduled_pickup_at', type: 'timestamptz', nullable: true })
  scheduledPickupAt: Date | null;

  @Column({ name: 'scheduled_delivery_at', type: 'timestamptz', nullable: true })
  scheduledDeliveryAt: Date | null;

  @Column({ name: 'actual_pickup_at', type: 'timestamptz', nullable: true })
  actualPickupAt: Date | null;

  @Column({ name: 'actual_delivery_at', type: 'timestamptz', nullable: true })
  actualDeliveryAt: Date | null;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  state: string;

  @Column({ name: 'pod_attachment_id', type: 'bigint', nullable: true })
  podAttachmentId: number | null;
}
