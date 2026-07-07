import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'odoo_ref', name: 'ir_rule' })
@Index(['modelName'])
export class IrRule {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 128, name: 'model_name' })
  modelName!: string;

  @Column({ type: 'jsonb', name: 'domain_filter', default: () => "'{}'::jsonb" })
  domainFilter!: Record<string, unknown>;

  @Column({ type: 'boolean', name: 'perm_read', default: true })
  permRead!: boolean;

  @Column({ type: 'boolean', name: 'perm_write', default: true })
  permWrite!: boolean;

  @Column({ type: 'boolean', name: 'perm_create', default: true })
  permCreate!: boolean;

  @Column({ type: 'boolean', name: 'perm_unlink', default: true })
  permUnlink!: boolean;

  @Column({ type: 'boolean', name: 'global_rule', default: false })
  globalRule!: boolean;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
