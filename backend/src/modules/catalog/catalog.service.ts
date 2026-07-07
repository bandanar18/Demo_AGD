import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'crypto';

import { LogisticsService } from './entities/logistics-service.entity';
import { ServiceCategory } from './entities/service-category.entity';
import { ServiceRate } from './entities/service-rate.entity';
import { ServiceRequirement } from './entities/service-requirement.entity';
import { ServiceDocInput } from './entities/service-doc-input.entity';
import { ServiceDocStatus } from './entities/service-doc-status.entity';
import { ServiceDeliverable } from './entities/service-deliverable.entity';
import { ProductTemplate } from './entities/product-template.entity';
import { HsCode } from './entities/hs-code.entity';

import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { AuditService } from '../../common/audit/audit.service';

const SERVICE_DETAIL_RELATIONS = [
  'provider', 'category', 'rates', 'rates.uom', 'requirements',
  'docInputs', 'docStatuses', 'deliverables',
];

function withServiceMetadata(serviceScope: Record<string, any> | undefined, providerType?: string | null, paymentPolicy?: Record<string, any>) {
  return {
    ...(serviceScope ?? {}),
    paymentPolicy: paymentPolicy ?? (serviceScope as any)?.paymentPolicy,
    providerType: providerType ?? (serviceScope as any)?.providerType,
    audience: (serviceScope as any)?.audience,
  };
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(LogisticsService) private serviceRepo: Repository<LogisticsService>,
    @InjectRepository(ServiceCategory) private categoryRepo: Repository<ServiceCategory>,
    @InjectRepository(ServiceRate) private rateRepo: Repository<ServiceRate>,
    @InjectRepository(ServiceRequirement) private reqRepo: Repository<ServiceRequirement>,
    @InjectRepository(ServiceDocInput) private docInputRepo: Repository<ServiceDocInput>,
    @InjectRepository(ServiceDocStatus) private docStatusRepo: Repository<ServiceDocStatus>,
    @InjectRepository(ServiceDeliverable) private deliverableRepo: Repository<ServiceDeliverable>,
    @InjectRepository(ProductTemplate) private productTmplRepo: Repository<ProductTemplate>,
    @InjectRepository(HsCode) private hsCodeRepo: Repository<HsCode>,
    private auditService: AuditService,
    private eventEmitter: EventEmitter2,
  ) {}

  async findAllPublic(query: CatalogQueryDto, roles: string[] = []) {
    const { search, categoryId, providerId, providerSlug, publishedOnly, page, limit } = query;
    const skip = (page - 1) * limit;

    const qb = this.serviceRepo.createQueryBuilder('service')
      .leftJoinAndSelect('service.provider', 'provider')
      .leftJoinAndSelect('service.category', 'category')
      .leftJoinAndSelect('service.rates', 'rates', 'rates.active = true')
      .leftJoinAndSelect('rates.uom', 'uom')
      .where('service.active = :active', { active: true });

    if (publishedOnly) {
      qb.andWhere('service.published = :published', { published: true });
    }

    if (search) {
      qb.andWhere('(service.name ILIKE :search OR service.description ILIKE :search)', { search: `%${search}%` });
    }
    if (categoryId) {
      qb.andWhere('service.category_id = :categoryId', { categoryId });
    }
    if (providerId) {
      qb.andWhere(
        `(service.provider_id = :providerId OR service.provider_id IN ` +
        `(SELECT mp.id FROM marketplace.marketplace_provider mp WHERE mp.partner_id = :providerId AND mp.active = true))`,
        { providerId },
      );
    }
    if (providerSlug) {
      qb.andWhere('provider.slug = :providerSlug', { providerSlug });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return { data, total, page, limit };
  }

  async findOneBySlug(slug: string, roles: string[] = []) {
    const service = await this.serviceRepo.findOne({
      where: { slug, active: true },
      relations: SERVICE_DETAIL_RELATIONS,
    });

    if (!service) {
      throw new NotFoundException(`Service ${slug} not found`);
    }

    return service;
  }

  async findOneById(id: string, operatorPartnerId?: string, operatorRoles?: string[]) {
    const service = await this.serviceRepo.findOne({
      where: { id, active: true },
      relations: SERVICE_DETAIL_RELATIONS,
    });

    if (!service) throw new NotFoundException(`Service ${id} not found`);

    const isAdmin = (operatorRoles ?? []).some((r) => /admin|superadmin/i.test(r));
    const isOwner = operatorPartnerId && (
      String(service.providerId) === String(operatorPartnerId) ||
      (service.provider?.partnerId != null && String(service.provider.partnerId) === String(operatorPartnerId))
    );
    if (!isAdmin && !isOwner) throw new ForbiddenException('Sin acceso a este servicio');

    return service;
  }

  async getCategories(includeAll = false) {
    const where = includeAll ? {} : { active: true };
    return this.categoryRepo.find({ where, order: { sortOrder: 'ASC', name: 'ASC' } });
  }

  async createCategory(dto: CreateCategoryDto, operatorId: string) {
    const slug = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const existing = await this.categoryRepo.findOne({ where: { slug } });
    if (existing) throw new ConflictException(`Ya existe una categoría con slug "${slug}".`);
    const cat = this.categoryRepo.create({
      name: dto.name.trim(),
      slug,
      description: dto.description?.trim() ?? null,
      parentId: dto.parentId ?? null,
      sortOrder: dto.sortOrder ?? 0,
      active: true,
      createdBy: operatorId,
    });
    return this.categoryRepo.save(cat);
  }

  async updateCategory(id: string, dto: UpdateCategoryDto, operatorId: string) {
    const cat = await this.categoryRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Categoría no encontrada.');
    if (dto.name && dto.name.trim() !== cat.name) {
      const newSlug = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const conflict = await this.categoryRepo.findOne({ where: { slug: newSlug } });
      if (conflict && conflict.id !== id) throw new ConflictException(`Ya existe una categoría con slug "${newSlug}".`);
      cat.slug = newSlug;
      cat.name = dto.name.trim();
    }
    if (dto.description !== undefined) cat.description = dto.description?.trim() ?? null;
    if (dto.sortOrder  !== undefined) cat.sortOrder  = dto.sortOrder;
    if (dto.parentId   !== undefined) cat.parentId   = dto.parentId ?? null;
    cat.updatedBy = operatorId;
    return this.categoryRepo.save(cat);
  }

  async deleteCategory(id: string) {
    const cat = await this.categoryRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Categoría no encontrada.');
    const inUse = await this.serviceRepo.count({ where: { categoryId: id, active: true } });
    if (inUse > 0) throw new ConflictException(`No se puede eliminar: ${inUse} servicio(s) usan esta categoría.`);
    cat.active = false;
    return this.categoryRepo.save(cat);
  }

  async getHsCodes(search?: string) {
    const query = this.hsCodeRepo.createQueryBuilder('hs').where('hs.is_active = :active', { active: true });

    if (search) {
      query.andWhere('(hs.code ILIKE :search OR hs.description ILIKE :search OR hs.chapter_name ILIKE :search)', { search: `%${search}%` });
    }

    return query.take(50).getMany();
  }

  async createService(dto: CreateServiceDto, operatorId: string) {
    // Resolve Odoo partner_id → marketplace_provider.id so the FK is correct.
    // PublishServicePage sends user.partner_id; the service table expects marketplace_provider.id.
    let resolvedProviderId = dto.providerId;
    let resolvedProviderType: string | null = null;
    try {
      const [row] = await this.serviceRepo.manager.query(
        `SELECT id, provider_type
         FROM marketplace.marketplace_provider
         WHERE active = true AND (partner_id = $1 OR id = $1)
         LIMIT 1`,
        [dto.providerId],
      );
      if (row) {
        resolvedProviderId = String(row.id);
        resolvedProviderType = row.provider_type ?? null;
      }
    } catch {
      // If the lookup fails (schema not ready), fall through and use the raw value
    }

    // Intentar crear el producto en Odoo; si falla (permisos / tabla inexistente)
    // continuamos sin bloquear la creación del servicio.
    let odooTmplId: string | null = null;
    try {
      let odooTmpl = this.productTmplRepo.create({
        name: dto.name,
        defaultCode: `${dto.providerId}-${dto.slug}`.slice(0, 64),
        description: dto.description,
        detailedType: 'service',
        saleOk: true,
        active: true,
      });
      odooTmpl = await this.productTmplRepo.save(odooTmpl);
      odooTmplId = odooTmpl.id;
    } catch (err) {
      // No lanzar: la tabla odoo_ref.product_template puede ser de solo lectura
      console.warn('[CatalogService] No se pudo crear ProductTemplate en odoo_ref:', (err as Error).message);
    }

    const code = `${resolvedProviderId}-${Date.now().toString().slice(-6)}`;

    let service = this.serviceRepo.create({
      uuid: randomUUID(),
      providerId: resolvedProviderId,
      categoryId: dto.categoryId,
      odooProductTmplId: odooTmplId,
      code,
      name: dto.name,
      slug: dto.slug,
      description: dto.description,
      serviceScope: withServiceMetadata(dto.serviceScope, resolvedProviderType, dto.paymentPolicy),
      slaMinutes: dto.slaMinutes,
      requiresSiduneaReference: dto.requiresSiduneaReference,
      requiresDocuments: dto.requiresDocuments,
      published: dto.published,
      images: dto.images ?? [],
      createdBy: operatorId,
    });

    service = await this.serviceRepo.save(service);

    if (dto.rates && dto.rates.length > 0) {
      const rates = dto.rates.map(r => this.rateRepo.create({
        uuid: randomUUID(),
        serviceId: service.id,
        uomId: r.uomId ?? null,
        currencyCode: r.currencyCode,
        price: r.price.toString(),
        minQuantity: (r.minQuantity ?? 0).toString(),
        validFrom: r.validFrom ?? null,
        validTo: r.validTo ?? null,
        rateConditions: r.rateConditions ?? {},
      }));
      await this.rateRepo.save(rates);
    }

    if (dto.requirements && dto.requirements.length > 0) {
      const reqs = dto.requirements.map((r, idx) => this.reqRepo.create({
        serviceId: service.id,
        requirementType: r.requirementType as any,
        code: r.code ?? `REQ-${service.id}-${idx + 1}`,
        name: r.name,
        description: r.description ?? null,
        mandatory: r.mandatory ?? true,
      }));
      await this.reqRepo.save(reqs);
    }

    if (dto.docInputs && dto.docInputs.length > 0) {
      await this.docInputRepo.save(
        dto.docInputs.map((d, i) => this.docInputRepo.create({
          uuid: randomUUID(),
          serviceId: service.id,
          typeKey: d.typeKey,
          label: d.label,
          required: d.required ?? true,
          sortOrder: i,
        })),
      );
    }

    if (dto.docStatuses && dto.docStatuses.length > 0) {
      await this.docStatusRepo.save(
        dto.docStatuses.map((s, i) => this.docStatusRepo.create({
          uuid: randomUUID(),
          serviceId: service.id,
          statusKey: s.statusKey,
          label: s.label,
          color: s.color ?? 'gray',
          isFinal: s.isFinal ?? false,
          sortOrder: i,
        })),
      );
    }

    if (dto.deliverables && dto.deliverables.length > 0) {
      await this.deliverableRepo.save(
        dto.deliverables.map((d, i) => this.deliverableRepo.create({
          uuid: randomUUID(),
          serviceId: service.id,
          label: d.label,
          description: d.description ?? null,
          sortOrder: i,
        })),
      );
    }

    await this.auditService.record({ userId: operatorId, action: 'create', modelName: 'marketplace_logistics_service', recordId: service.id, stateAfter: service as any });

    return this.serviceRepo.findOne({ where: { id: service.id }, relations: SERVICE_DETAIL_RELATIONS });
  }

  async updateService(id: string, dto: UpdateServiceDto, operator: { sub: string; partnerId?: string; roles?: string[] }) {
    const service = await this.serviceRepo.findOne({ where: { id, active: true }, relations: ['provider'] });
    if (!service) throw new NotFoundException('Service not found');

    const isAdmin = (operator.roles ?? []).some((r) => /admin|superadmin/i.test(r));
    const isCreator = service.createdBy != null && String(service.createdBy) === String(operator.sub);
    const isProviderOwner =
      operator.partnerId != null &&
      (String(service.providerId) === String(operator.partnerId) ||
        (service.provider?.partnerId != null && String(service.provider.partnerId) === String(operator.partnerId)));

    if (!isAdmin && !isCreator && !isProviderOwner) {
      throw new ForbiddenException('No puedes editar un servicio que no creaste.');
    }

    const oldState = { ...service };

    const {
      rates: incomingRates,
      requirements: incomingReqs,
      docInputs: incomingDocInputs,
      docStatuses: incomingDocStatuses,
      deliverables: incomingDeliverables,
      paymentPolicy: incomingPaymentPolicy,
      ...serviceFields
    } = dto as any;

    Object.assign(service, { ...serviceFields, updatedBy: operator.sub });
    service.serviceScope = withServiceMetadata(
      service.serviceScope,
      service.provider?.providerType ?? (service.serviceScope as any)?.providerType,
      incomingPaymentPolicy,
    );
    try {
      await this.serviceRepo.save(service);
    } catch (err: any) {
      if (err?.code === '23505') {
        throw new ConflictException('Ya existe un servicio con ese slug o codigo.');
      }
      throw err;
    }

    if (incomingRates !== undefined) {
      await this.rateRepo.delete({ serviceId: service.id } as any);
      if (incomingRates.length > 0) {
        await this.rateRepo.save(
          incomingRates.map((r: any) => this.rateRepo.create({
            uuid: randomUUID(),
            serviceId: service.id,
            uomId: r.uomId ?? null,
            currencyCode: r.currencyCode,
            price: r.price.toString(),
            minQuantity: (r.minQuantity ?? 0).toString(),
            validFrom: r.validFrom ?? null,
            validTo: r.validTo ?? null,
            rateConditions: r.rateConditions ?? {},
            updatedBy: operator.sub,
          })),
        );
      }
    }

    if (incomingReqs !== undefined) {
      await this.reqRepo.delete({ serviceId: service.id } as any);
      if (incomingReqs.length > 0) {
        await this.reqRepo.save(
          incomingReqs.map((r: any, idx: number) => this.reqRepo.create({
            uuid: randomUUID(),
            serviceId: service.id,
            requirementType: r.requirementType,
            code: r.code ?? `REQ-${service.id}-${idx + 1}`,
            name: r.name,
            description: r.description ?? null,
            mandatory: r.mandatory ?? true,
          })),
        );
      }
    }

    if (incomingDocInputs !== undefined) {
      await this.docInputRepo.delete({ serviceId: service.id } as any);
      if (incomingDocInputs.length > 0) {
        await this.docInputRepo.save(
          incomingDocInputs.map((d: any, i: number) => this.docInputRepo.create({
            uuid: randomUUID(),
            serviceId: service.id,
            typeKey: d.typeKey,
            label: d.label,
            required: d.required ?? true,
            sortOrder: i,
          })),
        );
      }
    }

    if (incomingDocStatuses !== undefined) {
      await this.docStatusRepo.delete({ serviceId: service.id } as any);
      if (incomingDocStatuses.length > 0) {
        await this.docStatusRepo.save(
          incomingDocStatuses.map((s: any, i: number) => this.docStatusRepo.create({
            uuid: randomUUID(),
            serviceId: service.id,
            statusKey: s.statusKey,
            label: s.label,
            color: s.color ?? 'gray',
            isFinal: s.isFinal ?? false,
            sortOrder: i,
          })),
        );
      }
    }

    if (incomingDeliverables !== undefined) {
      await this.deliverableRepo.delete({ serviceId: service.id } as any);
      if (incomingDeliverables.length > 0) {
        await this.deliverableRepo.save(
          incomingDeliverables.map((d: any, i: number) => this.deliverableRepo.create({
            uuid: randomUUID(),
            serviceId: service.id,
            label: d.label,
            description: d.description ?? null,
            sortOrder: i,
          })),
        );
      }
    }

    await this.auditService.record({ userId: operator.sub, action: 'update', modelName: 'marketplace_logistics_service', recordId: service.id, stateBefore: oldState as any, stateAfter: service as any });

    return this.serviceRepo.findOne({ where: { id: service.id }, relations: SERVICE_DETAIL_RELATIONS });
  }
}
