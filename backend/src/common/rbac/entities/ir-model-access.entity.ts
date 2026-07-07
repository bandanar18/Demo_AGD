import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'odoo_ref', name: 'ir_model_access' })
@Index(['modelName'])
export class IrModelAccess {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 128, name: 'model_name' })
  modelName!: string;

  @Column({ type: 'bigint', name: 'group_id', nullable: true })
  groupId!: string | null;

  @Column({ type: 'boolean', name: 'perm_read', default: false })
  permRead!: boolean;

  @Column({ type: 'boolean', name: 'perm_write', default: false })
  permWrite!: boolean;

  @Column({ type: 'boolean', name: 'perm_create', default: false })
  permCreate!: boolean;

  @Column({ type: 'boolean', name: 'perm_unlink', default: false })
  permUnlink!: boolean;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
