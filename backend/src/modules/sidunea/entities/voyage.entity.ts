import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_voyage' })
export class Voyage {
  @PrimaryGeneratedColumn({ type: 'int' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ name: 'vessel_id', type: 'int' })
  vesselId: number;

  @Column({ name: 'voyage_number', type: 'varchar', length: 50 })
  voyageNumber: string;

  @Column({ name: 'provider_id', type: 'bigint', nullable: true })
  providerId: number | null;

  @Column({ name: 'port_of_loading', type: 'varchar', length: 100, nullable: true })
  portOfLoading: string | null;

  @Column({ name: 'port_of_discharge', type: 'varchar', length: 100, nullable: true })
  portOfDischarge: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  eta: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  etd: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  ata: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  atd: Date | null;

  @Column({ type: 'varchar', length: 30, default: 'scheduled' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
