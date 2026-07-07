import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'odoo_ref', name: 'res_groups_users_rel' })
export class ResGroupUserRel {
  @PrimaryColumn({ type: 'bigint', name: 'group_id' })
  groupId!: string;

  @PrimaryColumn({ type: 'bigint', name: 'user_id' })
  userId!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
