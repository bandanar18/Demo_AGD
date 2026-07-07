import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { ImportOperation } from './import-operation.entity';
import { DiscrepancyItem } from './discrepancy-item.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_discrepancy_matrix' })
export class DiscrepancyMatrix {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'matrix_number', type: 'varchar', length: 64, unique: true })
  matrixNumber: string;

  @Column({ name: 'operation_id', type: 'bigint', nullable: true })
  operationId: number | null;

  @ManyToOne(() => ImportOperation)
  @JoinColumn({ name: 'operation_id' })
  operation: ImportOperation;

  @Column({ name: 'customs_office', type: 'varchar', length: 128, nullable: true })
  customsOffice: string | null;

  @Column({ name: 'vessel_name', type: 'varchar', length: 128, nullable: true })
  vesselName: string | null;

  @Column({ name: 'voyage_number', type: 'varchar', length: 64, nullable: true })
  voyageNumber: string | null;

  @Column({ name: 'manifest_number', type: 'varchar', length: 64, nullable: true })
  manifestNumber: string | null;

  @Column({ name: 'bl_number', type: 'varchar', length: 64, nullable: true })
  blNumber: string | null;

  @Column({ name: 'dua_number', type: 'varchar', length: 64, nullable: true })
  duaNumber: string | null;

  @Column({ name: 'consignee_name', type: 'varchar', length: 128, nullable: true })
  consigneeName: string | null;

  @Column({ name: 'container_id', type: 'varchar', length: 32, nullable: true })
  containerId: string | null;

  @Column({ name: 'container_type', type: 'varchar', length: 32, nullable: true })
  containerType: string | null;

  @Column({ name: 'responsible_user_id', type: 'bigint', nullable: true })
  responsibleUserId: number | null;

  @Column({ type: 'varchar', length: 32, default: 'En revisión' })
  status: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null;

  @OneToMany(() => DiscrepancyItem, item => item.matrix, { cascade: true })
  items: DiscrepancyItem[];
}
