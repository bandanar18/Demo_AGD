import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { UomCategory } from './uom-category.entity';

@Entity({ schema: 'odoo_ref', name: 'uom_uom' })
export class Uom {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'category_id', type: 'bigint' })
  categoryId: string;

  @ManyToOne(() => UomCategory, (category) => category.uoms)
  @JoinColumn({ name: 'category_id' })
  category: UomCategory;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'uom_type', type: 'varchar', length: 32, default: 'reference' })
  uomType: string;

  @Column({ type: 'numeric', precision: 18, scale: 5, default: 1.0 })
  factor: string;

  @Column({ type: 'numeric', precision: 18, scale: 5, default: 0.01 })
  rounding: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
