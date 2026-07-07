import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';

import { ICurrentUser } from '../../common/auth/current-user.decorator';
import { AuditService } from '../../common/audit/audit.service';
import { AbacPolicy } from '../../common/rbac/abac.policy';
import { Company } from './entities/company.entity';
import { CompanyMembership } from './entities/company-membership.entity';
import { CompanyInvitation } from './entities/company-invitation.entity';
import {
  CreateCompanyDto,
  UpdateCompanyDto,
  VerifyCompanyDto,
  InviteMemberDto,
  AcceptInvitationDto,
  CompanyQueryDto,
} from './dto/company.dto';

@Injectable()
export class CompaniesService {
  private readonly logger = new Logger(CompaniesService.name);

  constructor(
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
    @InjectRepository(CompanyMembership)
    private readonly membershipRepo: Repository<CompanyMembership>,
    @InjectRepository(CompanyInvitation)
    private readonly invitationRepo: Repository<CompanyInvitation>,
    private readonly auditService: AuditService,
    private readonly abacPolicy: AbacPolicy,
    private readonly events: EventEmitter2,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // Create company
  // ─────────────────────────────────────────────────────────────────────────
  async create(dto: CreateCompanyDto, actor: ICurrentUser): Promise<Company> {
    const company = this.companyRepo.create({
      companyType: 'company',
      name: dto.name,
      vat: dto.vat ?? null,
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      mobile: dto.mobile ?? null,
      street: dto.street ?? null,
      street2: dto.street2 ?? null,
      city: dto.city ?? null,
      stateName: dto.state_name ?? null,
      countryCode: dto.country_code ?? null,
      zip: dto.zip ?? null,
      website: dto.website ?? null,
      active: true,
    });

    const saved = await this.companyRepo.save(company);

    // Auto-link creator as admin member
    const membership = this.membershipRepo.create({
      userId: actor.sub,
      partnerId: saved.id,
      roleScope: 'admin',
      status: 'active',
      approvedBy: actor.sub,
      approvedAt: new Date(),
    });
    await this.membershipRepo.save(membership);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.company',
      recordId: saved.id,
      action: 'create',
      permission: 'create',
      stateAfter: { name: saved.name, vat: saved.vat },
      roleCodes: actor.roles,
    });

    this.events.emit('company.created', { companyId: saved.id, actorId: actor.sub });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // List companies (ABAC aware)
  // ─────────────────────────────────────────────────────────────────────────
  async findAll(query: CompanyQueryDto, actor: ICurrentUser): Promise<{ data: Company[]; total: number }> {
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const qb = this.companyRepo.createQueryBuilder('c')
      .where('c.company_type = :ct', { ct: 'company' });

    if (!isSuperAdmin) {
      // ABAC: user only sees their own companies
      const memberPartnerIds = await this.membershipRepo
        .createQueryBuilder('m')
        .select('m.partner_id')
        .where('m.user_id = :uid', { uid: actor.sub })
        .andWhere('m.status = :st', { st: 'active' })
        .getRawMany();
      const ids = memberPartnerIds.map((r: Record<string, string>) => r['m_partner_id']);
      if (!ids.length) return { data: [], total: 0 };
      qb.andWhere('c.id IN (:...ids)', { ids });
    }

    if (query.search) {
      qb.andWhere('(c.name ILIKE :s OR c.vat ILIKE :s OR c.email ILIKE :s)', {
        s: `%${query.search}%`,
      });
    }

    if (query.active !== undefined) {
      qb.andWhere('c.active = :active', { active: query.active });
    }

    if (query.country_code) {
      qb.andWhere('c.country_code = :cc', { cc: query.country_code });
    }

    qb.skip(skip).take(limit).orderBy('c.created_at', 'DESC');

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Find one (ABAC aware)
  // ─────────────────────────────────────────────────────────────────────────
  async findOne(id: string, actor: ICurrentUser): Promise<Company> {
    const company = await this.companyRepo.findOne({ where: { id } });
    if (!company) throw new NotFoundException(`Empresa ${id} no encontrada`);

    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      const membership = await this.membershipRepo.findOne({
        where: { userId: actor.sub, partnerId: id, status: 'active' },
      });
      if (!membership) throw new ForbiddenException('Sin acceso a esta empresa');
    }

    return company;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Update company
  // ─────────────────────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateCompanyDto, actor: ICurrentUser): Promise<Company> {
    const company = await this.findOne(id, actor);
    const stateBefore = { name: company.name, vat: company.vat };

    // Only admin members or superadmin can update
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      const membership = await this.membershipRepo.findOne({
        where: { userId: actor.sub, partnerId: id, roleScope: 'admin', status: 'active' },
      });
      if (!membership) throw new ForbiddenException('Solo el administrador de la empresa puede modificarla');
    }

    if (dto.name !== undefined) company.name = dto.name;
    if (dto.vat !== undefined) company.vat = dto.vat ?? null;
    if (dto.email !== undefined) company.email = dto.email ?? null;
    if (dto.phone !== undefined) company.phone = dto.phone ?? null;
    if (dto.mobile !== undefined) company.mobile = dto.mobile ?? null;
    if (dto.street !== undefined) company.street = dto.street ?? null;
    if (dto.street2 !== undefined) company.street2 = dto.street2 ?? null;
    if (dto.city !== undefined) company.city = dto.city ?? null;
    if (dto.state_name !== undefined) company.stateName = dto.state_name ?? null;
    if (dto.country_code !== undefined) company.countryCode = dto.country_code ?? null;
    if (dto.zip !== undefined) company.zip = dto.zip ?? null;
    if (dto.website !== undefined) company.website = dto.website ?? null;

    const saved = await this.companyRepo.save(company);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.company',
      recordId: id,
      action: 'write',
      permission: 'write',
      stateBefore,
      stateAfter: { name: saved.name, vat: saved.vat },
      roleCodes: actor.roles,
    });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Verify company (approve / reject / suspend / reactivate)
  // ─────────────────────────────────────────────────────────────────────────
  async verify(id: string, dto: VerifyCompanyDto, actor: ICurrentUser): Promise<Company> {
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) throw new ForbiddenException('Solo Superadmin puede verificar empresas');

    const company = await this.companyRepo.findOne({ where: { id } });
    if (!company) throw new NotFoundException(`Empresa ${id} no encontrada`);

    const stateBefore = { active: company.active };

    if (dto.action === 'approve' || dto.action === 'reactivate') {
      company.active = true;
    } else if (dto.action === 'reject' || dto.action === 'suspend') {
      company.active = false;
    }

    const saved = await this.companyRepo.save(company);

    const eventName = dto.action === 'approve' || dto.action === 'reactivate'
      ? 'company.verified'
      : 'company.suspended';

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.company',
      recordId: id,
      action: dto.action,
      permission: 'write',
      stateBefore,
      stateAfter: { active: saved.active },
      roleCodes: actor.roles,
      metadata: { notes: dto.notes },
    });

    this.events.emit(eventName, { companyId: id, actorId: actor.sub, notes: dto.notes });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Members
  // ─────────────────────────────────────────────────────────────────────────
  async getMembers(companyId: string, actor: ICurrentUser): Promise<CompanyMembership[]> {
    await this.findOne(companyId, actor); // enforces ABAC
    return this.membershipRepo.find({ where: { partnerId: companyId } });
  }

  async inviteMember(companyId: string, dto: InviteMemberDto, actor: ICurrentUser): Promise<CompanyInvitation> {
    await this.findOne(companyId, actor); // enforces ABAC

    // Only admin can invite
    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      const membership = await this.membershipRepo.findOne({
        where: { userId: actor.sub, partnerId: companyId, roleScope: 'admin', status: 'active' },
      });
      if (!membership) throw new ForbiddenException('Solo el administrador puede invitar miembros');
    }

    // Check no duplicate pending invitation
    const existing = await this.invitationRepo.findOne({
      where: { partnerId: companyId, inviteeEmail: dto.invitee_email, status: 'pending' },
    });
    if (existing) throw new ConflictException('Ya existe una invitación pendiente para este email');

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72);

    const invitation = this.invitationRepo.create({
      partnerId: companyId,
      invitedBy: actor.sub,
      inviteeEmail: dto.invitee_email,
      roleScope: dto.role_scope,
      expiresAt,
      notes: dto.notes ?? null,
    });

    const saved = await this.invitationRepo.save(invitation);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.company_invitation',
      recordId: saved.id,
      action: 'create',
      permission: 'create',
      stateAfter: { inviteeEmail: dto.invitee_email, roleScope: dto.role_scope },
      roleCodes: actor.roles,
    });

    this.events.emit('membership.invitation_sent', {
      companyId,
      inviteeEmail: dto.invitee_email,
      token: saved.token,
    });

    return saved;
  }

  async acceptInvitation(dto: AcceptInvitationDto, actor: ICurrentUser): Promise<CompanyMembership> {
    const invitation = await this.invitationRepo.findOne({ where: { token: dto.token, status: 'pending' } });
    if (!invitation) throw new NotFoundException('Invitación inválida o expirada');
    if (new Date() > invitation.expiresAt) {
      invitation.status = 'expired';
      await this.invitationRepo.save(invitation);
      throw new NotFoundException('La invitación ha expirado');
    }

    // Create membership
    const membership = this.membershipRepo.create({
      userId: actor.sub,
      partnerId: invitation.partnerId,
      roleScope: invitation.roleScope,
      status: 'active',
      approvedBy: invitation.invitedBy,
      approvedAt: new Date(),
    });
    const savedMembership = await this.membershipRepo.save(membership);

    // Mark invitation as accepted
    invitation.status = 'accepted';
    invitation.acceptedBy = actor.sub;
    invitation.acceptedAt = new Date();
    await this.invitationRepo.save(invitation);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.company_membership',
      recordId: savedMembership.id,
      action: 'create',
      permission: 'create',
      stateAfter: { partnerId: invitation.partnerId, roleScope: invitation.roleScope },
      roleCodes: actor.roles,
    });

    this.events.emit('membership.added', {
      companyId: invitation.partnerId,
      userId: actor.sub,
      roleScope: invitation.roleScope,
    });

    return savedMembership;
  }

  async removeMember(companyId: string, userId: string, actor: ICurrentUser): Promise<void> {
    await this.findOne(companyId, actor); // enforces ABAC

    const isSuperAdmin = actor.roles.includes('superadmin') || actor.roles.includes('admin_funcional');
    if (!isSuperAdmin) {
      const actorMembership = await this.membershipRepo.findOne({
        where: { userId: actor.sub, partnerId: companyId, roleScope: 'admin', status: 'active' },
      });
      if (!actorMembership) throw new ForbiddenException('Solo el administrador puede desvincular miembros');
    }

    const membership = await this.membershipRepo.findOne({
      where: { userId, partnerId: companyId, status: 'active' },
    });
    if (!membership) throw new NotFoundException('Membresía no encontrada');

    membership.status = 'removed';
    membership.removedBy = actor.sub;
    membership.removedAt = new Date();
    await this.membershipRepo.save(membership);

    await this.auditService.record({
      userId: actor.sub,
      actorPartnerId: actor.partner_id,
      modelName: 'marketplace.company_membership',
      recordId: membership.id,
      action: 'remove',
      permission: 'write',
      stateBefore: { status: 'active' },
      stateAfter: { status: 'removed' },
      roleCodes: actor.roles,
    });

    this.events.emit('membership.removed', { companyId, userId, actorId: actor.sub });
  }
}
