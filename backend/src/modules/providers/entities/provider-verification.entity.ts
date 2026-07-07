import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ResUser } from '../../users/entities/res-user.entity';
import { Provider } from './provider.entity';

export type VerificationStatus = 'pending' | 'approved' | 'observed' | 'expired' | 'rejected';

@Entity({ schema: 'marketplace', name: 'marketplace_provider_verification' })
export class ProviderVerification {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @Column({ type: 'bigint', name: 'created_by', nullable: true })
  createdBy!: string | null;

  @Column({ type: 'bigint', name: 'updated_by', nullable: true })
  updatedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'bigint', name: 'provider_id' })
  providerId!: string;

  @ManyToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider!: Provider;

  @Column({ name: 'verification_type', type: 'varchar', length: 64 })
  verificationType!: string;

  @Column({ name: 'document_number', type: 'varchar', length: 128, nullable: true })
  documentNumber!: string | null;

  @Column({ name: 'issued_at', type: 'date', nullable: true })
  issuedAt!: string | null;

  @Column({ name: 'expires_at', type: 'date', nullable: true })
  expiresAt!: string | null;

  @Column({ type: 'varchar', length: 24, default: 'pending' })
  status!: VerificationStatus;

  @Column({ name: 'attachment_id', type: 'bigint', nullable: true })
  attachmentId!: string | null;

  @Column({ name: 'verified_by', type: 'bigint', nullable: true })
  verifiedBy!: string | null;

  @ManyToOne(() => ResUser, { nullable: true })
  @JoinColumn({ name: 'verified_by' })
  verifier?: ResUser | null;

  @Column({ name: 'verified_at', type: 'timestamptz', nullable: true })
  verifiedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  observation!: string | null;
}
