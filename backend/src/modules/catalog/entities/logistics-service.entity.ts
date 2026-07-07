import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Provider } from '../../providers/entities/provider.entity';
import { ServiceCategory } from './service-category.entity';
import { ProductTemplate } from './product-template.entity';
import { ServiceRequirement } from './service-requirement.entity';
import { ServiceRate } from './service-rate.entity';
import { ServiceDocInput } from './service-doc-input.entity';
import { ServiceDocStatus } from './service-doc-status.entity';
import { ServiceDeliverable } from './service-deliverable.entity';

@Entity({ schema: 'marketplace', name: 'marketplace_logistics_service' })
export class LogisticsService {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'uuid', unique: true })
  uuid: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'bigint', nullable: true })
  updatedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @Column({ name: 'provider_id', type: 'bigint' })
  providerId: string;

  @ManyToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' })
  provider: Provider;

  @Column({ name: 'category_id', type: 'bigint' })
  categoryId: string;

  @ManyToOne(() => ServiceCategory)
  @JoinColumn({ name: 'category_id' })
  category: ServiceCategory;

  @Column({ name: 'odoo_product_tmpl_id', type: 'bigint', nullable: true })
  odooProductTmplId: string | null;

  @ManyToOne(() => ProductTemplate)
  @JoinColumn({ name: 'odoo_product_tmpl_id' })
  odooProductTemplate: ProductTemplate | null;

  @Column({ type: 'varchar', length: 64, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'service_scope', type: 'jsonb', default: {} })
  serviceScope: Record<string, any>;

  @Column({ name: 'sla_minutes', type: 'int', nullable: true })
  slaMinutes: number | null;

  @Column({ name: 'requires_sidunea_reference', type: 'boolean', default: false })
  requiresSiduneaReference: boolean;

  @Column({ name: 'requires_documents', type: 'boolean', default: false })
  requiresDocuments: boolean;

  @Column({ type: 'boolean', default: false })
  published: boolean;

  // Fotos del servicio (rutas relativas). images[0] = portada.
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  images: string[];

  @OneToMany(() => ServiceRequirement, req => req.service)
  requirements: ServiceRequirement[];

  @OneToMany(() => ServiceRate, rate => rate.service)
  rates: ServiceRate[];

  @OneToMany(() => ServiceDocInput, di => di.service)
  docInputs: ServiceDocInput[];

  @OneToMany(() => ServiceDocStatus, ds => ds.service)
  docStatuses: ServiceDocStatus[];

  @OneToMany(() => ServiceDeliverable, d => d.service)
  deliverables: ServiceDeliverable[];
}
