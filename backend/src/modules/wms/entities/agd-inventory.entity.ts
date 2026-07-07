import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_agd_inventory' })
export class AgdInventory {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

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

  // Columnas originales de migración 021
  @Column({ name: 'provider_id', type: 'bigint', nullable: true })
  providerId: number | null;

  @Column({ name: 'location_id', type: 'bigint', nullable: true })
  locationId: number | null;

  @Column({ name: 'reception_act_id', type: 'bigint', nullable: true })
  receptionActId: number | null;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'item_type', type: 'varchar', length: 32, nullable: true })
  itemType: string | null;

  @Column({ name: 'item_reference', type: 'varchar', length: 128, nullable: true })
  itemReference: string | null;

  @Column({ type: 'integer', nullable: true })
  quantity: number | null;

  @Column({ name: 'weight_kg', type: 'numeric', precision: 14, scale: 3, nullable: true })
  weightKg: string | null;

  @Column({ type: 'varchar', length: 32, default: 'stored' })
  status: string;

  // Columnas añadidas en migración 026
  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'bl_reference_id', type: 'bigint', nullable: true })
  blReferenceId: number | null;

  @Column({ name: 'container_reference_id', type: 'bigint', nullable: true })
  containerReferenceId: number | null;

  @Column({ name: 'consignee_partner_id', type: 'bigint', nullable: true })
  consigneePartnerId: number | null;

  @Column({ name: 'customs_regime', type: 'varchar', length: 32, nullable: true })
  customsRegime: string | null;

  @Column({ name: 'inventory_status', type: 'varchar', length: 32, default: 'stored' })
  inventoryStatus: string;

  @Column({ name: 'package_quantity', type: 'numeric', precision: 12, scale: 2, nullable: true })
  packageQuantity: string | null;

  @Column({ name: 'gross_weight_kg', type: 'numeric', precision: 12, scale: 3, nullable: true })
  grossWeightKg: string | null;

  @Column({ name: 'volume_m3', type: 'numeric', precision: 10, scale: 3, nullable: true })
  volumeM3: string | null;

  @Column({ name: 'entry_at', type: 'timestamptz', nullable: true })
  entryAt: Date | null;

  @Column({ name: 'exit_at', type: 'timestamptz', nullable: true })
  exitAt: Date | null;

  @Column({ name: 'hold_reason', type: 'text', nullable: true })
  holdReason: string | null;

  @Column({ type: 'jsonb', default: '{}' })
  attributes: Record<string, any>;
}
