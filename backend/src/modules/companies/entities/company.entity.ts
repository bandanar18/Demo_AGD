import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ResPartner } from '../../users/entities/res-partner.entity';
import { CompanyMembership } from './company-membership.entity';

/**
 * Company entity — wrapper around res_partner (company_type = 'company').
 * Provides typed access to company-related partner records.
 */
@Entity({ schema: 'odoo_ref', name: 'res_partner' })
export class Company {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'parent_id', nullable: true })
  parentId!: string | null;

  @ManyToOne(() => ResPartner, { nullable: true })
  @JoinColumn({ name: 'parent_id' })
  parent?: ResPartner | null;

  @Column({ type: 'varchar', length: 20, name: 'company_type', default: 'company' })
  companyType!: 'person' | 'company';

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  vat!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  mobile!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  street!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  street2!: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  city!: string | null;

  @Column({ type: 'varchar', length: 128, name: 'state_name', nullable: true })
  stateName!: string | null;

  @Column({ type: 'char', length: 2, name: 'country_code', nullable: true })
  countryCode!: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  zip!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website!: string | null;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @OneToMany(() => CompanyMembership, (m) => m.company)
  memberships!: CompanyMembership[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
