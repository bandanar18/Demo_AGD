import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_import_operation' })
export class ImportOperation {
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

  @Column({ name: 'operation_number', type: 'varchar', length: 64, unique: true })
  operationNumber: string;

  @Column({ name: 'order_id', type: 'bigint', nullable: true })
  orderId: number | null;

  @Column({ name: 'client_partner_id', type: 'bigint' })
  clientPartnerId: number;

  @Column({ name: 'customs_agent_provider_id', type: 'bigint', nullable: true })
  customsAgentProviderId: number | null;

  @Column({ name: 'agd_provider_id', type: 'bigint', nullable: true })
  agdProviderId: number | null;

  @Column({ name: 'shipping_line_provider_id', type: 'bigint', nullable: true })
  shippingLineProviderId: number | null;

  @Column({ name: 'manifest_reference_id', type: 'bigint', nullable: true })
  manifestReferenceId: number | null;

  @Column({ name: 'bl_reference_id', type: 'bigint', nullable: true })
  blReferenceId: number | null;

  @Column({ type: 'varchar', length: 32 })
  status: string;

  @Column({ name: 'port_of_loading', type: 'varchar', length: 128, nullable: true })
  portOfLoading: string | null;

  @Column({ name: 'port_of_discharge', type: 'varchar', length: 128, nullable: true })
  portOfDischarge: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  eta: Date | null;

  @Column({ name: 'cargo_details', type: 'jsonb', default: '{}' })
  cargoDetails: Record<string, any>;

  @Column({ name: 'sidunea_state', type: 'varchar', length: 64, nullable: true })
  siduneaState: string | null;

  @Column({ name: 'hs_code_id', type: 'bigint', nullable: true })
  hsCodeId: number | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;
}
