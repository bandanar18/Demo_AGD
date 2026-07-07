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
import { MembershipRoleScope } from './company-membership.entity';

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'cancelled';

@Entity({ schema: 'marketplace', name: 'marketplace_company_invitation' })
export class CompanyInvitation {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', name: 'uuid', default: () => 'gen_random_uuid()' })
  uuid!: string;

  @Column({ type: 'bigint', name: 'partner_id' })
  partnerId!: string;

  @ManyToOne(() => Company)
  @JoinColumn({ name: 'partner_id' })
  company!: Company;

  @Column({ type: 'bigint', name: 'invited_by' })
  invitedBy!: string;

  @ManyToOne(() => ResUser, { eager: true })
  @JoinColumn({ name: 'invited_by' })
  inviter!: ResUser;

  @Column({ type: 'varchar', length: 255, name: 'invitee_email' })
  inviteeEmail!: string;

  @Column({ type: 'varchar', length: 64, name: 'role_scope' })
  roleScope!: MembershipRoleScope;

  @Column({ type: 'varchar', length: 128 })
  token!: string;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'varchar', length: 24, default: 'pending' })
  status!: InvitationStatus;

  @Column({ type: 'bigint', name: 'accepted_by', nullable: true })
  acceptedBy!: string | null;

  @ManyToOne(() => ResUser, { nullable: true })
  @JoinColumn({ name: 'accepted_by' })
  accepter?: ResUser | null;

  @Column({ type: 'timestamptz', name: 'accepted_at', nullable: true })
  acceptedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
