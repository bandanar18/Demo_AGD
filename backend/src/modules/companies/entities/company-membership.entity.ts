import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ResUser } from '../../users/entities/res-user.entity';
import { Company } from './company.entity';

export type MembershipRoleScope =
  | 'admin'
  | 'operator'
  | 'approver'
  | 'financial'
  | 'viewer'
  | 'customs_agent'
  | 'driver'
  | 'dispatcher'
  | 'container_yard';

export type MembershipStatus = 'pending' | 'active' | 'suspended' | 'removed';

@Entity({ schema: 'marketplace', name: 'marketplace_company_membership' })
export class CompanyMembership {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', name: 'uuid', default: () => 'gen_random_uuid()' })
  uuid!: string;

  @Column({ type: 'bigint', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => ResUser, { eager: true })
  @JoinColumn({ name: 'user_id' })
  user!: ResUser;

  @Column({ type: 'bigint', name: 'partner_id' })
  partnerId!: string;

  @ManyToOne(() => Company)
  @JoinColumn({ name: 'partner_id' })
  company!: Company;

  @Column({ type: 'varchar', length: 64, name: 'role_scope' })
  roleScope!: MembershipRoleScope;

  @Column({ type: 'varchar', length: 24, default: 'pending' })
  status!: MembershipStatus;

  @Column({ type: 'bigint', name: 'approved_by', nullable: true })
  approvedBy!: string | null;

  @ManyToOne(() => ResUser, { nullable: true })
  @JoinColumn({ name: 'approved_by' })
  approver?: ResUser | null;

  @Column({ type: 'timestamptz', name: 'approved_at', nullable: true })
  approvedAt!: Date | null;

  @Column({ type: 'bigint', name: 'removed_by', nullable: true })
  removedBy!: string | null;

  @ManyToOne(() => ResUser, { nullable: true })
  @JoinColumn({ name: 'removed_by' })
  remover?: ResUser | null;

  @Column({ type: 'timestamptz', name: 'removed_at', nullable: true })
  removedAt!: Date | null;

  @Column({ type: 'text', name: 'removal_reason', nullable: true })
  removalReason!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
