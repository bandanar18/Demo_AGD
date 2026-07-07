import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CurrentUser, ICurrentUser } from '../../common/auth/current-user.decorator';
import { RequirePermission } from '../../common/rbac/rbac.decorator';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { ProvidersService } from './providers.service';
import {
  AgdProfileDto,
  CarrierProfileDto,
  ConsolidatorProfileDto,
  CreateProviderDto,
  CustomsAgentProfileDto,
  ProviderQueryDto,
  ShippingLineProfileDto,
  UpdateProviderDto,
  UpsertProviderProfileDto,
  VerifyProviderDto,
  agdProfileSchema,
  carrierProfileSchema,
  consolidatorProfileSchema,
  createProviderSchema,
  customsAgentProfileSchema,
  providerQuerySchema,
  shippingLineProfileSchema,
  updateProviderSchema,
  upsertProviderProfileSchema,
  verifyProviderSchema,
} from './dto/provider.dto';

@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  // ── Create ──────────────────────────────────────────────────────────────
  @Post()
  @HttpCode(201)
  @RequirePermission('marketplace.provider', 'create')
  create(
    @Body(new ZodValidationPipe(createProviderSchema)) dto: CreateProviderDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.create(dto, actor);
  }

  // ── List ─────────────────────────────────────────────────────────────────
  @Get()
  @RequirePermission('marketplace.provider', 'read')
  findAll(
    @Query(new ZodValidationPipe(providerQuerySchema)) query: ProviderQueryDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.findAll(query, actor);
  }

  // ── Detail ───────────────────────────────────────────────────────────────
  @Get(':id')
  @RequirePermission('marketplace.provider', 'read')
  findOne(@Param('id') id: string, @CurrentUser() actor: ICurrentUser) {
    return this.providersService.findOne(id, actor);
  }

  // ── Update ───────────────────────────────────────────────────────────────
  @Patch(':id')
  @RequirePermission('marketplace.provider', 'write')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateProviderSchema)) dto: UpdateProviderDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.update(id, dto, actor);
  }

  // ── Verify ───────────────────────────────────────────────────────────────
  @Post(':id/verify')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  verify(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(verifyProviderSchema)) dto: VerifyProviderDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.verify(id, dto, actor);
  }

  // ── Verification history ──────────────────────────────────────────────────
  @Get(':id/verifications')
  @RequirePermission('marketplace.provider', 'read')
  getVerificationHistory(@Param('id') id: string, @CurrentUser() actor: ICurrentUser) {
    return this.providersService.getVerificationHistory(id, actor);
  }

  // ── Public profile ────────────────────────────────────────────────────────
  @Post(':id/profile')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  upsertProfile(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(upsertProviderProfileSchema)) dto: UpsertProviderProfileDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.upsertProfile(id, dto, actor);
  }

  // ── Specialized profiles ──────────────────────────────────────────────────
  @Post(':id/agd-profile')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  upsertAgdProfile(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(agdProfileSchema)) dto: AgdProfileDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.upsertAgdProfile(id, dto, actor);
  }

  @Post(':id/carrier-profile')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  upsertCarrierProfile(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(carrierProfileSchema)) dto: CarrierProfileDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.upsertCarrierProfile(id, dto, actor);
  }

  @Post(':id/customs-profile')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  upsertCustomsProfile(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(customsAgentProfileSchema)) dto: CustomsAgentProfileDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.upsertCustomsAgentProfile(id, dto, actor);
  }

  @Post(':id/consolidator-profile')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  upsertConsolidatorProfile(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(consolidatorProfileSchema)) dto: ConsolidatorProfileDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.upsertConsolidatorProfile(id, dto, actor);
  }

  @Post(':id/shipping-profile')
  @HttpCode(200)
  @RequirePermission('marketplace.provider', 'write')
  upsertShippingProfile(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(shippingLineProfileSchema)) dto: ShippingLineProfileDto,
    @CurrentUser() actor: ICurrentUser,
  ) {
    return this.providersService.upsertShippingLineProfile(id, dto, actor);
  }
}
