import { Controller, Get, Post, Body, Query, UseGuards, UsePipes } from '@nestjs/common';
import { WmsService } from './wms.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import {
  createLocationSchema, CreateLocationDto,
  registerReceptionSchema, RegisterReceptionDto,
  relocateInventorySchema, RelocateInventoryDto,
  dispatchInventorySchema, DispatchInventoryDto,
} from './dto/wms.dto';

@Controller('wms')
@UseGuards(JwtAuthGuard)
export class WmsController {
  constructor(private readonly wmsService: WmsService) {}

  @Get('locations')
  getLocations(@CurrentUser() user: any) {
    return this.wmsService.getLocations(user.partner_id);
  }

  @Post('locations')
  @UsePipes(new ZodValidationPipe(createLocationSchema))
  createLocation(@Body() dto: CreateLocationDto, @CurrentUser() user: any) {
    return this.wmsService.createLocation(user.partner_id, dto);
  }

  @Post('reception')
  @UsePipes(new ZodValidationPipe(registerReceptionSchema))
  registerReception(@Body() dto: RegisterReceptionDto, @CurrentUser() user: any) {
    return this.wmsService.registerReception(user.partner_id, user.id, dto);
  }

  @Get('inventory')
  getInventory(@CurrentUser() user: any) {
    return this.wmsService.getInventory(user.partner_id);
  }

  @Post('inventory/move')
  @UsePipes(new ZodValidationPipe(relocateInventorySchema))
  relocateInventory(@Body() dto: RelocateInventoryDto, @CurrentUser() user: any) {
    return this.wmsService.relocateInventory(user.partner_id, user.id, dto);
  }

  @Post('inventory/dispatch')
  @UsePipes(new ZodValidationPipe(dispatchInventorySchema))
  dispatchInventory(@Body() dto: DispatchInventoryDto, @CurrentUser() user: any) {
    return this.wmsService.dispatchInventory(user.partner_id, user.id, dto);
  }

  @Get('movements')
  getMovements(
    @CurrentUser() user: any,
    @Query('inventoryId') inventoryId?: string,
  ) {
    return this.wmsService.getMovements(
      user.partner_id,
      inventoryId ? parseInt(inventoryId, 10) : undefined,
    );
  }

  @Get('scale-tickets')
  getScaleTickets(@Query('caseId') caseId?: string) {
    return this.wmsService.getScaleTickets(caseId ? parseInt(caseId, 10) : undefined);
  }
}
