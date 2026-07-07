import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { TosService } from './tos.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import {
  createVehicleSchema, CreateVehicleDto,
  createDriverSchema, CreateDriverDto,
  bookAppointmentSchema, BookAppointmentDto,
  registerGateSchema, RegisterGateDto,
  createSlotSchema, CreateSlotDto,
  updateTransportOrderStatusSchema, UpdateTransportOrderStatusDto,
  assignTransportOrderSchema, AssignTransportOrderDto,
} from './dto/tos.dto';

@Controller('tos')
@UseGuards(JwtAuthGuard)
export class TosController {
  constructor(private readonly tosService: TosService) {}

  // ─── Transport Orders & Tracking ────────────────────────────────────────────

  @Get('transport-orders')
  getTransportOrders(@CurrentUser() user: any) {
    return this.tosService.getTransportOrders(user.partner_id);
  }

  @Get('transport-orders/:id/tracking')
  async getTransportOrderTracking(@Param('id') id: string, @CurrentUser() user: any) {
    const order = await this.tosService.getTransportOrderById(parseInt(id, 10), user.partner_id);
    return (order as any).tracking ?? [];
  }

  @Patch('transport-orders/:id/status')
  updateTransportOrderStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTransportOrderStatusSchema)) dto: UpdateTransportOrderStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.tosService.updateTransportOrderStatus(parseInt(id, 10), user.partner_id, dto);
  }

  @Patch('transport-orders/:id/assign')
  assignTransportOrder(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(assignTransportOrderSchema)) dto: AssignTransportOrderDto,
    @CurrentUser() user: any,
  ) {
    return this.tosService.assignTransportOrder(parseInt(id, 10), user.partner_id, dto);
  }

  // ─── Vehicles & Drivers ─────────────────────────────────────────────────────

  @Get('vehicles')
  getVehicles(@CurrentUser() user: any) {
    return this.tosService.getVehicles(user.partner_id);
  }

  @Post('vehicles')
  createVehicle(@Body(new ZodValidationPipe(createVehicleSchema)) dto: CreateVehicleDto, @CurrentUser() user: any) {
    return this.tosService.createVehicle(user.partner_id, dto);
  }

  @Get('drivers')
  getDrivers(@CurrentUser() user: any) {
    return this.tosService.getDrivers(user.partner_id);
  }

  @Post('drivers')
  createDriver(@Body(new ZodValidationPipe(createDriverSchema)) dto: CreateDriverDto, @CurrentUser() user: any) {
    return this.tosService.createDriver(user.partner_id, dto);
  }

  // ─── Slots (public read, admin write) ───────────────────────────────────────

  @Get('slots')
  getSlots() {
    return this.tosService.getSlots();
  }

  @Get('slots/admin')
  getSlotsAdmin(@CurrentUser() user: any) {
    return this.tosService.getSlotsAdmin(user.partner_id);
  }

  @Post('slots')
  createSlot(@Body(new ZodValidationPipe(createSlotSchema)) dto: CreateSlotDto, @CurrentUser() user: any) {
    return this.tosService.createSlot(user.partner_id, dto);
  }

  @Patch('slots/:id/toggle')
  toggleSlot(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tosService.toggleSlot(parseInt(id, 10), user.partner_id);
  }

  // ─── Appointments ────────────────────────────────────────────────────────────

  @Get('appointments/my')
  getMyAppointments(@CurrentUser() user: any) {
    return this.tosService.getMyAppointments(user.partner_id);
  }

  @Post('appointments')
  bookAppointment(@Body(new ZodValidationPipe(bookAppointmentSchema)) dto: BookAppointmentDto, @CurrentUser() user: any) {
    return this.tosService.bookAppointment(user.partner_id, dto);
  }

  // ─── Gate Control ────────────────────────────────────────────────────────────

  @Post('gate/scan')
  scanGate(@Body(new ZodValidationPipe(registerGateSchema)) dto: RegisterGateDto, @CurrentUser() user: any) {
    return this.tosService.scanGate(user.sub, dto);
  }

  // ─── Operaciones reservables (para agendar citas) ───────────────────────────

  @Get('bookable-operations')
  getBookableOperations(@CurrentUser() user: any) {
    return this.tosService.getBookableOperations(user.partner_id);
  }
}
