import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_agd_inventory_movement' })
export class InventoryMovement {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'inventory_id', type: 'bigint' })
  inventoryId: number;

  @Column({ name: 'from_location_id', type: 'bigint', nullable: true })
  fromLocationId: number | null;

  @Column({ name: 'to_location_id', type: 'bigint', nullable: true })
  toLocationId: number | null;

  @Column({ name: 'operator_id', type: 'bigint' })
  operatorId: number;

  @Column({ name: 'movement_type', type: 'varchar', length: 32 })
  movementType: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;
}
