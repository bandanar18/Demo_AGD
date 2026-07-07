import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Provider } from './provider.entity';

// ─────────────────────────────────────────────────────────────────────────────
// AGD Profile
// ─────────────────────────────────────────────────────────────────────────────
@Entity({ schema: 'marketplace', name: 'marketplace_agd_profile' })
export class AgdProfile {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'provider_id', unique: true })
  providerId!: string;

  @OneToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider!: Provider;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'varchar', length: 255, name: 'warehouse_name', nullable: true })
  warehouseName!: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'total_capacity_m3', nullable: true })
  totalCapacityM3!: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'available_capacity_m3', nullable: true })
  availableCapacityM3!: string | null;

  @Column({ type: 'jsonb', default: [] })
  zones!: unknown[];

  @Column({ type: 'jsonb', name: 'customs_regimes', default: [] })
  customsRegimes!: string[];

  @Column({ type: 'boolean', name: 'has_romana', default: false })
  hasRomana!: boolean;

  @Column({ type: 'boolean', name: 'has_inspection', default: false })
  hasInspection!: boolean;

  @Column({ type: 'boolean', name: 'has_reefer', default: false })
  hasReefer!: boolean;

  @Column({ type: 'boolean', name: 'has_dangerous_goods', default: false })
  hasDangerousGoods!: boolean;

  @Column({ type: 'jsonb', default: {} })
  coordinates!: Record<string, unknown>;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Carrier Profile
// ─────────────────────────────────────────────────────────────────────────────
@Entity({ schema: 'marketplace', name: 'marketplace_carrier_profile' })
export class CarrierProfile {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'provider_id', unique: true })
  providerId!: string;

  @OneToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider!: Provider;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'integer', name: 'fleet_size', default: 0 })
  fleetSize!: number;

  @Column({ type: 'jsonb', name: 'vehicle_types', default: [] })
  vehicleTypes!: string[];

  @Column({ type: 'jsonb', name: 'cargo_types', default: [] })
  cargoTypes!: string[];

  @Column({ type: 'jsonb', name: 'coverage_zones', default: [] })
  coverageZones!: unknown[];

  @Column({ type: 'boolean', name: 'has_gps', default: false })
  hasGps!: boolean;

  @Column({ type: 'boolean', name: 'has_insurance', default: false })
  hasInsurance!: boolean;

  @Column({ type: 'date', name: 'insurance_expiry', nullable: true })
  insuranceExpiry!: string | null;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Customs Agent Profile
// ─────────────────────────────────────────────────────────────────────────────
@Entity({ schema: 'marketplace', name: 'marketplace_customs_agent_profile' })
export class CustomsAgentProfile {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'provider_id', unique: true })
  providerId!: string;

  @OneToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider!: Provider;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'varchar', length: 128, name: 'license_number', nullable: true })
  licenseNumber!: string | null;

  @Column({ type: 'date', name: 'license_expiry', nullable: true })
  licenseExpiry!: string | null;

  @Column({ type: 'jsonb', default: [] })
  specialties!: string[];

  @Column({ type: 'integer', name: 'portfolio_size', default: 0 })
  portfolioSize!: number;

  @Column({ type: 'jsonb', name: 'operates_at', default: [] })
  operatesAt!: string[];

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Consolidator Profile
// ─────────────────────────────────────────────────────────────────────────────
@Entity({ schema: 'marketplace', name: 'marketplace_consolidator_profile' })
export class ConsolidatorProfile {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'provider_id', unique: true })
  providerId!: string;

  @OneToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider!: Provider;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'jsonb', name: 'consolidation_types', default: [] })
  consolidationTypes!: string[];

  @Column({ type: 'jsonb', default: [] })
  routes!: unknown[];

  @Column({ type: 'jsonb', name: 'container_types', default: [] })
  containerTypes!: string[];

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shipping Line Profile
// ─────────────────────────────────────────────────────────────────────────────
@Entity({ schema: 'marketplace', name: 'marketplace_shipping_line_profile' })
export class ShippingLineProfile {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'provider_id', unique: true })
  providerId!: string;

  @OneToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider!: Provider;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'varchar', length: 10, name: 'scac_code', nullable: true })
  scacCode!: string | null;

  @Column({ type: 'jsonb', name: 'ports_of_call', default: [] })
  portsOfCall!: string[];

  @Column({ type: 'jsonb', default: [] })
  services!: unknown[];

  @Column({ type: 'integer', name: 'vessel_count', default: 0 })
  vesselCount!: number;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;
}
