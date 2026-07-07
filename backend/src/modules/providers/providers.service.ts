import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ICurrentUser } from '../../common/auth/current-user.decorator';
import { AuditService } from '../../common/audit/audit.service';
import { Provider, ProviderStatus } from './entities/provider.entity';
import { ProviderProfile } from './entities/provider-profile.entity';
import { ProviderVerification } from './entities/provider-verification.entity';
import {
  AgdProfile,
  CarrierProfile,
  CustomsAgentProfile,
  ConsolidatorProfile,
  ShippingLineProfile,
} from './entities/specialized-profiles.entity';
import {
  CreateProviderDto,
  UpdateProviderDto,
  VerifyProviderDto,
  UpsertProviderProfileDto,
  AgdProfileDto,
  CarrierProfileDto,
  CustomsAgentProfileDto,
  ConsolidatorProfileDto,
  ShippingLineProfileDto,
  ProviderQueryDto,
} from './dto/provider.dto';

@Injectable()
export class ProvidersService {
  private readonly logger = new Logger(ProvidersService.name);

  constructor(
    @InjectRepository(Provider)
    private readonly providerRepo: Repository<Provider>,
    @InjectRepository(ProviderProfile)
    private readonly profileRepo: Repository<ProviderProfile>,
    @InjectRepository(ProviderVerification)
    private readonly verificationRepo: Repository<ProviderVerification>,
    @InjectRepository(AgdProfile)
    private readonly agdRepo: Repository<AgdProfile>,
    @InjectRepository(CarrierProfile)
    private readonly carrierRepo: Repository<CarrierProfile>,
    @InjectRepository(CustomsAgentProfile)
    private readonly customsRepo: Repository<CustomsAgentProfile>,
    @InjectRepository(ConsolidatorProfile)
    private readonly consolidatorRepo: Repository<ConsolidatorProfile>,
    @InjectRepository(ShippingLineProfile)
    private readonly shippingRepo: Repository<ShippingLineProfile>,
    private readonly auditService: AuditService,
    private readonly events: EventEmitter2,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // Create provider
  // ─────────────────────────────────────────────────────────────────────────
  async create(dto: CreateProviderDto, actor: ICurrentUser): Promise<Provider> {
    // Slug uniqueness check
    const existing = await this.providerRepo.findOne({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException(`El slug '${dto.slug}' ya está en uso`);

    const provider = this.providerRepo.create({
      partnerId: dto.partner_id ?? null,
      providerType: dto.provider_type,
      legalName: dto.legal_name,
      tradeName: dto.trade_name ?? null,
      taxId: dto.tax_id ?? null,
      slug: dto.slug,
      status: 'pending',
      metadata: dto.metadata ?? {},
    });

    const saved = await this.providerRepo.save(provider);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.provider',
      recordId: saved.id,
      recordUuid: saved.uuid,
      action: 'create',
      permission: 'create',
      stateAfter: { legalName: saved.legalName, providerType: saved.providerType, status: saved.status },
      roleCodes: actor.roles,
    });

    this.events.emit('provider.registered', {
      providerId: saved.id,
      providerType: saved.providerType,
      actorId: actor.sub,
    });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Find all (with filters)
  // ─────────────────────────────────────────────────────────────────────────
  async findAll(query: ProviderQueryDto, actor: ICurrentUser): Promise<{ data: Provider[]; total: number }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const qb = this.providerRepo.createQueryBuilder('p')
      .leftJoinAndSelect('p.profile', 'profile');

    if (query.search) {
      qb.where('(p.legal_name ILIKE :s OR p.trade_name ILIKE :s OR p.slug ILIKE :s)', {
        s: `%${query.search}%`,
      });
    }

    if (query.provider_type) {
      qb.andWhere('p.provider_type = :type', { type: query.provider_type });
    }

    if (query.status) {
      qb.andWhere('p.status = :status', { status: query.status });
    } else {
      // Non-admins only see verified providers
      const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
      if (!isSuperAdmin) {
        qb.andWhere('p.status = :status', { status: 'verified' });
      }
    }

    qb.skip(skip).take(limit).orderBy('p.created_at', 'DESC');
    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Find one
  // ─────────────────────────────────────────────────────────────────────────
  async findOne(id: string, actor: ICurrentUser): Promise<Provider> {
    const provider = await this.providerRepo.findOne({
      where: { id },
      relations: ['profile', 'partner'],
    });
    if (!provider) throw new NotFoundException(`Proveedor ${id} no encontrado`);

    // Non-admin can only see verified providers
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin && provider.status !== 'verified') {
      throw new ForbiddenException('Sin acceso a este proveedor');
    }

    return provider;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Update provider
  // ─────────────────────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateProviderDto, actor: ICurrentUser): Promise<Provider> {
    const provider = await this.providerRepo.findOne({ where: { id } });
    if (!provider) throw new NotFoundException(`Proveedor ${id} no encontrado`);

    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      throw new ForbiddenException('Sin permiso para modificar este proveedor');
    }

    const stateBefore = { legalName: provider.legalName, status: provider.status };

    if (dto.legal_name !== undefined) provider.legalName = dto.legal_name;
    if (dto.trade_name !== undefined) provider.tradeName = dto.trade_name ?? null;
    if (dto.tax_id !== undefined) provider.taxId = dto.tax_id ?? null;
    if (dto.partner_id !== undefined) provider.partnerId = dto.partner_id ?? null;
    if (dto.metadata !== undefined) provider.metadata = dto.metadata;

    const saved = await this.providerRepo.save(provider);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.provider',
      recordId: id,
      recordUuid: saved.uuid,
      action: 'write',
      permission: 'write',
      stateBefore,
      stateAfter: { legalName: saved.legalName },
      roleCodes: actor.roles,
    });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Verify provider
  // ─────────────────────────────────────────────────────────────────────────
  async verify(id: string, dto: VerifyProviderDto, actor: ICurrentUser): Promise<Provider> {
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) throw new ForbiddenException('Solo Superadmin puede verificar proveedores');

    const provider = await this.providerRepo.findOne({ where: { id } });
    if (!provider) throw new NotFoundException(`Proveedor ${id} no encontrado`);

    const stateBefore = { status: provider.status };
    const newStatus = dto.action as ProviderStatus;
    provider.status = newStatus;

    const saved = await this.providerRepo.save(provider);

    // Record verification history
    const verification = this.verificationRepo.create({
      providerId: id,
      verifiedBy: actor.sub,
      verificationType: dto.action,
      observation: dto.notes ?? null,
      status: dto.action === 'verified' ? 'approved' : dto.action === 'rejected' ? 'rejected' : 'pending',
      verifiedAt: new Date(),
    });
    await this.verificationRepo.save(verification);

    const eventMap: Record<string, string> = {
      verified: 'provider.verified',
      rejected: 'provider.rejected',
      suspended: 'provider.suspended',
      reactivated: 'provider.verified',
    };

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.provider',
      recordId: id,
      recordUuid: saved.uuid,
      action: dto.action,
      permission: 'write',
      stateBefore,
      stateAfter: { status: saved.status },
      roleCodes: actor.roles,
      metadata: { notes: dto.notes },
    });

    this.events.emit(eventMap[dto.action] ?? 'provider.verified', {
      providerId: id,
      action: dto.action,
      actorId: actor.sub,
    });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public profile (upsert)
  // ─────────────────────────────────────────────────────────────────────────
  async upsertProfile(id: string, dto: UpsertProviderProfileDto, actor: ICurrentUser): Promise<ProviderProfile> {
    const provider = await this.providerRepo.findOne({ where: { id } });
    if (!provider) throw new NotFoundException(`Proveedor ${id} no encontrado`);

    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      throw new ForbiddenException('Sin permiso para modificar el perfil');
    }

    let profile = await this.profileRepo.findOne({ where: { providerId: id } });

    if (!profile) {
      profile = this.profileRepo.create({ providerId: id });
    }

    profile.summary = (dto as any).headline ?? (dto as any).summary ?? null;
    profile.description = dto.description ?? null;
    profile.coverage = dto.coverage_zones ?? [];
    profile.businessHours = dto.operating_hours ?? {};

    const saved = await this.profileRepo.save(profile);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.provider_profile',
      recordId: saved.id,
      action: 'write',
      permission: 'write',
      roleCodes: actor.roles,
    });

    this.events.emit('provider.profile_updated', { providerId: id, actorId: actor.sub });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Specialized profiles (upsert helpers)
  // ─────────────────────────────────────────────────────────────────────────
  private async assertProviderAccess(id: string, actor: ICurrentUser): Promise<Provider> {
    const provider = await this.providerRepo.findOne({ where: { id } });
    if (!provider) throw new NotFoundException(`Proveedor ${id} no encontrado`);
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      throw new ForbiddenException('Sin permiso para modificar este perfil especializado');
    }
    return provider;
  }

  async upsertAgdProfile(id: string, dto: AgdProfileDto, actor: ICurrentUser): Promise<AgdProfile> {
    await this.assertProviderAccess(id, actor);
    let profile = await this.agdRepo.findOne({ where: { providerId: id } });
    if (!profile) profile = this.agdRepo.create({ providerId: id });

    profile.warehouseName = dto.warehouse_name ?? null;
    profile.totalCapacityM3 = dto.total_capacity_m3?.toString() ?? null;
    profile.availableCapacityM3 = dto.available_capacity_m3?.toString() ?? null;
    profile.zones = dto.zones ?? [];
    profile.customsRegimes = dto.customs_regimes ?? [];
    profile.hasRomana = dto.has_romana ?? false;
    profile.hasInspection = dto.has_inspection ?? false;
    profile.hasReefer = dto.has_reefer ?? false;
    profile.hasDangerousGoods = dto.has_dangerous_goods ?? false;
    profile.coordinates = dto.coordinates ?? {};
    profile.metadata = dto.metadata ?? {};

    return this.agdRepo.save(profile);
  }

  async upsertCarrierProfile(id: string, dto: CarrierProfileDto, actor: ICurrentUser): Promise<CarrierProfile> {
    await this.assertProviderAccess(id, actor);
    let profile = await this.carrierRepo.findOne({ where: { providerId: id } });
    if (!profile) profile = this.carrierRepo.create({ providerId: id });

    profile.fleetSize = dto.fleet_size ?? 0;
    profile.vehicleTypes = dto.vehicle_types ?? [];
    profile.cargoTypes = dto.cargo_types ?? [];
    profile.coverageZones = dto.coverage_zones ?? [];
    profile.hasGps = dto.has_gps ?? false;
    profile.hasInsurance = dto.has_insurance ?? false;
    profile.insuranceExpiry = dto.insurance_expiry ?? null;
    profile.metadata = dto.metadata ?? {};

    return this.carrierRepo.save(profile);
  }

  async upsertCustomsAgentProfile(id: string, dto: CustomsAgentProfileDto, actor: ICurrentUser): Promise<CustomsAgentProfile> {
    await this.assertProviderAccess(id, actor);
    let profile = await this.customsRepo.findOne({ where: { providerId: id } });
    if (!profile) profile = this.customsRepo.create({ providerId: id });

    profile.licenseNumber = dto.license_number ?? null;
    profile.licenseExpiry = dto.license_expiry ?? null;
    profile.specialties = dto.specialties ?? [];
    profile.portfolioSize = dto.portfolio_size ?? 0;
    profile.operatesAt = dto.operates_at ?? [];
    profile.metadata = dto.metadata ?? {};

    return this.customsRepo.save(profile);
  }

  async upsertConsolidatorProfile(id: string, dto: ConsolidatorProfileDto, actor: ICurrentUser): Promise<ConsolidatorProfile> {
    await this.assertProviderAccess(id, actor);
    let profile = await this.consolidatorRepo.findOne({ where: { providerId: id } });
    if (!profile) profile = this.consolidatorRepo.create({ providerId: id });

    profile.consolidationTypes = dto.consolidation_types ?? [];
    profile.routes = dto.routes ?? [];
    profile.containerTypes = dto.container_types ?? [];
    profile.metadata = dto.metadata ?? {};

    return this.consolidatorRepo.save(profile);
  }

  async upsertShippingLineProfile(id: string, dto: ShippingLineProfileDto, actor: ICurrentUser): Promise<ShippingLineProfile> {
    await this.assertProviderAccess(id, actor);
    let profile = await this.shippingRepo.findOne({ where: { providerId: id } });
    if (!profile) profile = this.shippingRepo.create({ providerId: id });

    profile.scacCode = dto.scac_code ?? null;
    profile.portsOfCall = dto.ports_of_call ?? [];
    profile.services = dto.services ?? [];
    profile.vesselCount = dto.vessel_count ?? 0;
    profile.metadata = dto.metadata ?? {};

    return this.shippingRepo.save(profile);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Get verification history
  // ─────────────────────────────────────────────────────────────────────────
  async getVerificationHistory(id: string, actor: ICurrentUser): Promise<ProviderVerification[]> {
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) throw new ForbiddenException('Sin permiso para consultar historial de verificación');

    return this.verificationRepo.find({
      where: { providerId: id },
      order: { createdAt: 'DESC' },
    });
  }
}
