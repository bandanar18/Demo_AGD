import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ProductCategory } from './product-category.entity';
import { Uom } from './uom.entity';

@Entity({ schema: 'odoo_ref', name: 'product_template' })
export class ProductTemplate {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'category_id', type: 'bigint', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => ProductCategory)
  @JoinColumn({ name: 'category_id' })
  category: ProductCategory | null;

  @Column({ name: 'uom_id', type: 'bigint', nullable: true })
  uomId: string | null;

  @ManyToOne(() => Uom)
  @JoinColumn({ name: 'uom_id' })
  uom: Uom | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'default_code', type: 'varchar', length: 64, nullable: true })
  defaultCode: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'detailed_type', type: 'varchar', length: 32, default: 'service' })
  detailedType: string;

  @Column({ name: 'list_price', type: 'numeric', precision: 18, scale: 2, default: 0 })
  listPrice: string;

  @Column({ name: 'currency_code', type: 'char', length: 3, default: 'USD' })
  currencyCode: string;

  @Column({ name: 'sale_ok', type: 'boolean', default: true })
  saleOk: boolean;

  @Column({ name: 'purchase_ok', type: 'boolean', default: false })
  purchaseOk: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
