import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ResPartner } from './res-partner.entity';

@Entity({ schema: 'odoo_ref', name: 'res_users' })
export class ResUser {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'partner_id' })
  partnerId!: string;

  @ManyToOne(() => ResPartner, { eager: true })
  @JoinColumn({ name: 'partner_id' })
  partner!: ResPartner;

  @Column({ type: 'varchar', length: 255, unique: true })
  login!: string;

  @Column({ type: 'text', name: 'password_hash' })
  passwordHash!: string;

  @Column({ type: 'boolean', default: false })
  share!: boolean;

  @Column({ type: 'varchar', length: 64, default: 'America/Caracas' })
  timezone!: string;

  @Column({ type: 'varchar', length: 16, name: 'language_code', default: 'es_VE' })
  languageCode!: string;

  @Column({ type: 'timestamptz', name: 'last_login_at', nullable: true })
  lastLoginAt!: Date | null;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
