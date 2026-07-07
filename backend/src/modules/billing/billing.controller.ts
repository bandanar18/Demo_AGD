import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  // ─── Invoices ──────────────────────────────────────────────────────────────

  @Get('invoices')
  getInvoices(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.billingService.getInvoices({
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
  }

  @Get('invoices/:id')
  getInvoice(@Param('id') id: string) {
    return this.billingService.getInvoiceById(parseInt(id, 10));
  }

  @Get('operations/:id/invoices')
  getInvoicesByOperation(@Param('id') id: string) {
    return this.billingService.getInvoicesByOperation(parseInt(id, 10));
  }

  @Get('orders/:id/statement')
  getStatement(@Param('id') id: string) {
    return this.billingService.getOrderStatement(parseInt(id, 10));
  }

  @Get('commission-rules')
  getCommissionRules() {
    return this.billingService.getCommissionRules();
  }

  // ─── Payments ──────────────────────────────────────────────────────────────

  @Get('invoices/:id/payments')
  getPaymentsByInvoice(@Param('id') id: string) {
    return this.billingService.getPaymentsByInvoice(parseInt(id, 10));
  }

  @Get('operations/:id/payments')
  getPaymentsByOperation(@Param('id') id: string) {
    return this.billingService.getPaymentsByOperation(parseInt(id, 10));
  }

  @Post('payments')
  createPayment(@Body() body: any, @Req() req: any) {
    return this.billingService.createPayment({
      ...body,
      partnerId: body.partnerId ?? req.user?.partner_id,
    });
  }

  @Patch('payments/:id/confirm')
  confirmPayment(@Param('id') id: string, @Req() req: any) {
    return this.billingService.confirmPayment(parseInt(id, 10), req.user?.sub);
  }

  // ─── Settlements ────────────────────────────────────────────────────────────

  @Get('settlements')
  getSettlements(
    @Query('providerId') providerId?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.billingService.getSettlements({
      providerId: providerId ? parseInt(providerId, 10) : undefined,
      status,
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    });
  }

  @Get('settlements/:id')
  getSettlement(@Param('id') id: string) {
    return this.billingService.getSettlementById(parseInt(id, 10));
  }

  @Post('settlements')
  @HttpCode(HttpStatus.CREATED)
  createSettlement(@Body() body: any, @Req() req: any) {
    return this.billingService.createSettlement({
      ...body,
      createdBy: req.user?.sub,
    });
  }

  @Patch('settlements/:id/status')
  updateSettlementStatus(@Param('id') id: string, @Body() body: { status: string }, @Req() req: any) {
    return this.billingService.updateSettlementStatus(parseInt(id, 10), body.status, req.user?.sub);
  }
}
