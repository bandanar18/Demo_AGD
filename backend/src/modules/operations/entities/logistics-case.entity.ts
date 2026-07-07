import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_logistics_cases' })
export class LogisticsCase {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'fur_code', type: 'varchar', length: 64 })
  furCode: string;

  @Column({ name: 'operation_type', type: 'varchar', length: 16 })
  operationType: string;

  @Column({ type: 'varchar', length: 32 })
  status: string;

  @Column({ name: 'client_partner_id', type: 'bigint' })
  clientPartnerId: number;

  @Column({ name: 'owner_user_id', type: 'bigint' })
  ownerUserId: number;

  @Column({ name: 'customs_agent_partner_id', type: 'bigint', nullable: true })
  customsAgentPartnerId: number | null;

  @Column({ name: 'agd_provider_id', type: 'bigint', nullable: true })
  agdProviderId: number | null;

  @Column({ name: 'transporter_provider_id', type: 'bigint', nullable: true })
  transporterProviderId: number | null;

  @Column({ name: 'shipping_line_provider_id', type: 'bigint', nullable: true })
  shippingLineProviderId: number | null;

  @Column({ name: 'port_of_loading', type: 'varchar', length: 128, nullable: true })
  portOfLoading: string | null;

  @Column({ name: 'port_of_discharge', type: 'varchar', length: 128, nullable: true })
  portOfDischarge: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  incoterm: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  eta: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  etd: Date | null;

  @Column({ name: 'cargo_details', type: 'jsonb', default: '{}' })
  cargoDetails: Record<string, any>;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  @Column({ name: 'sidunea_state', type: 'varchar', length: 64, nullable: true })
  siduneaState: string | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null;
}
