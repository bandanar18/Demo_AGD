import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
} from '@nestjs/common';

import { CurrentUser, ICurrentUser } from '../../common/auth/current-user.decorator';
import { RequirePermission } from '../../common/rbac/rbac.decorator';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { CompaniesService } from './companies.service';
import {
  AcceptInvitationDto,
  CompanyQueryDto,
  CreateCompanyDto,
  InviteMemberDto,
  UpdateCompanyDto,
  VerifyCompanyDto,
  acceptInvitationSchema,
  companyQuerySchema,
  createCompanySchema,
  inviteMemberSchema,
  updateCompanySchema,
  verifyCompanySchema,
} from './dto/company.dto';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  // ── Create ──────────────────────────────────────────────────────────────
  @Post()
  @HttpCode(201)
  @RequirePermission('marketplace.company', 'create')
  @UsePipes(new ZodValidationPipe(createCompanySchema))
  create(@Body() dto: CreateCompanyDto, @CurrentUser() actor: ICurrentUser) {
    return this.companiesService.create(dto, actor);
  }

  // ── List ─────────────────────────────────────────────────────────────────
  @Get()
  @RequirePermission('marketplace.company', 'read')
  findAll(
    @Query(new ZodValidationPipe(companyQuerySchema)) query: CompanyQueryDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.companiesService.findAll(query, actor);
  }

  // ── Detail ───────────────────────────────────────────────────────────────
  @Get(':id')
  @RequirePermission('marketplace.company', 'read')
  findOne(@Param('id') id: string, @CurrentUser() actor: ICurrentUser) {
    return this.companiesService.findOne(id, actor);
  }

  // ── Update ───────────────────────────────────────────────────────────────
  @Patch(':id')
  @RequirePermission('marketplace.company', 'write')
  @UsePipes(new ZodValidationPipe(updateCompanySchema))
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCompanyDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.companiesService.update(id, dto, actor);
  }

  // ── Verify (Superadmin / Admin Funcional) ────────────────────────────────
  @Post(':id/verify')
  @HttpCode(200)
  @RequirePermission('marketplace.company', 'write')
  verify(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(verifyCompanySchema)) dto: VerifyCompanyDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.companiesService.verify(id, dto, actor);
  }

  // ── Members ──────────────────────────────────────────────────────────────
  @Get(':id/members')
  @RequirePermission('marketplace.company', 'read')
  getMembers(@Param('id') id: string, @CurrentUser() actor: ICurrentUser) {
    return this.companiesService.getMembers(id, actor);
  }

  @Post(':id/members/invite')
  @HttpCode(201)
  @RequirePermission('marketplace.company', 'write')
  inviteMember(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(inviteMemberSchema)) dto: InviteMemberDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.companiesService.inviteMember(id, dto, actor);
  }

  @Post('invitations/accept')
  @HttpCode(200)
  @RequirePermission('marketplace.company', 'create')
  acceptInvitation(
    @Body(new ZodValidationPipe(acceptInvitationSchema)) dto: AcceptInvitationDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.companiesService.acceptInvitation(dto, actor);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  @RequirePermission('marketplace.company', 'write')
  removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.companiesService.removeMember(id, userId, actor);
  }
}
