import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, UseGuards, Req,
} from '@nestjs/common';
import { ShippingService } from './shipping.service';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';

@Controller('shipping')
@UseGuards(JwtAuthGuard)
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  // ─── Vessels ───────────────────────────────────────────────────────────────

  @Get('vessels')
  getVessels(@Query('providerId') providerId?: string, @Req() req?: any) {
    const pid = providerId ? parseInt(providerId, 10) : req?.user?.partner_id;
    return this.shippingService.getVessels(pid);
  }

  @Get('vessels/:id')
  getVessel(@Param('id') id: string) {
    return this.shippingService.getVesselById(parseInt(id, 10));
  }

  @Post('vessels')
  createVessel(@Req() req: any, @Body() body: any) {
    const providerId = req.user?.partner_id;
    return this.shippingService.createVessel(providerId, body);
  }

  @Patch('vessels/:id')
  updateVessel(@Param('id') id: string, @Body() body: any) {
    return this.shippingService.updateVessel(parseInt(id, 10), body);
  }

  @Delete('vessels/:id')
  deleteVessel(@Param('id') id: string) {
    return this.shippingService.deleteVessel(parseInt(id, 10));
  }

  // ─── Voyages ───────────────────────────────────────────────────────────────

  @Get('voyages')
  getVoyages(
    @Query('providerId') providerId?: string,
    @Query('vesselId')   vesselId?: string,
    @Req() req?: any,
  ) {
    const pid = providerId ? parseInt(providerId, 10) : req?.user?.partner_id;
    const vid = vesselId ? parseInt(vesselId, 10) : undefined;
    return this.shippingService.getVoyages(pid, vid);
  }

  @Get('voyages/:id')
  getVoyage(@Param('id') id: string) {
    return this.shippingService.getVoyageById(parseInt(id, 10));
  }

  @Post('voyages')
  createVoyage(@Req() req: any, @Body() body: any) {
    const providerId = req.user?.partner_id;
    return this.shippingService.createVoyage(providerId, body);
  }

  @Patch('voyages/:id')
  updateVoyage(@Param('id') id: string, @Body() body: any) {
    return this.shippingService.updateVoyage(parseInt(id, 10), body);
  }

  // ─── Canal aduanal / SIDUNEA Status ────────────────────────────────────────

  @Get('operations/:id/canal-history')
  getCanalHistory(@Param('id') id: string) {
    return this.shippingService.getCanalHistory(parseInt(id, 10));
  }

  @Post('operations/:id/canal-status')
  registerCanalStatus(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: any,
  ) {
    return this.shippingService.registerCanalStatus({
      operationId: parseInt(id, 10),
      isImport: body.isImport ?? true,
      canal: body.canal,
      statusType: body.statusType,
      duaNumber: body.duaNumber,
      payload: body.payload,
      recordedBy: req.user?.user_id,
    });
  }
}
