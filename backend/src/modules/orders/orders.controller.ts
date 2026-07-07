import {
  BadRequestException, Body, Controller, Get, Param,
  Patch, Post, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { OrdersService } from './orders.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import {
  addToCartSchema, AddToCartDto,
  requestQuotationSchema, RequestQuotationDto,
  updateQuotationPriceSchema, UpdateQuotationPriceDto,
  acceptQuotationSchema, AcceptQuotationDto,
  registerQuotationPaymentSchema, RegisterQuotationPaymentDto,
  updateSuborderStateSchema, UpdateSuborderStateDto,
  updateQuotationProcessStatusSchema, UpdateQuotationProcessStatusDto,
  updateQuotationDocumentStatusSchema, UpdateQuotationDocumentStatusDto,
} from './dto/orders.dto';
import { getRequirements } from './document-requirements';

const quotationDocsDir = join(process.cwd(), 'uploads', 'quotation-docs');
mkdirSync(quotationDocsDir, { recursive: true });

const docStorage = diskStorage({
  destination: quotationDocsDir,
  filename: (_, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
});

const ALLOWED_MIMES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXTS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

function isAllowedFile(file: { mimetype: string; originalname: string }): boolean {
  if (ALLOWED_MIMES.includes(file.mimetype)) return true;
  const ext = extname(file.originalname).toLowerCase();
  return ALLOWED_EXTS.includes(ext);
}


@Controller()
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('cart')
  getCart(@CurrentUser() user: any) {
    return this.ordersService.getCart(user.partner_id);
  }

  @Post('cart/items')
  addToCart(
    @Body(new ZodValidationPipe(addToCartSchema)) dto: AddToCartDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.addToCart(user.partner_id, dto);
  }

  @Post('quotations/request')
  requestQuotation(
    @Body(new ZodValidationPipe(requestQuotationSchema)) dto: RequestQuotationDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.requestQuotation(user, dto);
  }

  @Get('quotations/client')
  getClientQuotations(@CurrentUser() user: any) {
    return this.ordersService.getClientQuotations(user);
  }

  @Get('quotations/provider')
  getProviderQuotations(@CurrentUser() user: any) {
    return this.ordersService.getProviderQuotations(user.partner_id);
  }

  @Get('quotations/:id')
  getQuotationById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getQuotationById(id, user);
  }

  @Get('quotations/document-requirements/:operationType')
  getDocumentRequirements(@Param('operationType') operationType: string) {
    return getRequirements(operationType);
  }

  @Get('quotations/:id/document-requirements')
  getQuotationDocumentRequirements(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getDocumentRequirementsForQuotation(id, user);
  }

  @Get('quotations/:id/process-statuses')
  getQuotationProcessStatuses(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getProcessStatusesForQuotation(id, user);
  }

  @Patch('quotations/:id/process-status')
  updateQuotationProcessStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateQuotationProcessStatusSchema)) dto: UpdateQuotationProcessStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.updateQuotationProcessStatus(id, user, dto);
  }

  @Patch('quotations/:id/quote')
  updateQuotationPrice(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateQuotationPriceSchema)) dto: UpdateQuotationPriceDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.updateQuotationPrice(id, user.partner_id, dto);
  }

  @Post('quotations/:id/accept')
  acceptQuotation(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(acceptQuotationSchema)) dto: AcceptQuotationDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.acceptQuotation(id, user.partner_id, dto);
  }

  @Post('quotations/:id/pay')
  registerQuotationPayment(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(registerQuotationPaymentSchema)) dto: RegisterQuotationPaymentDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.registerQuotationPayment(id, user, dto);
  }

  @Get('quotations/:id/payments')
  getQuotationPayments(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getQuotationPayments(id, user);
  }

  @Patch('quotations/:id/payments/:paymentId/confirm')
  confirmQuotationPayment(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.confirmQuotationPayment(id, paymentId, user);
  }

  @Post('quotations/:id/documents')
  @UseInterceptors(FileInterceptor('file', {
    storage: docStorage,
    fileFilter: (_, file, cb) => cb(null, isAllowedFile(file)),
    limits: { fileSize: 10 * 1024 * 1024 },
  }))
  uploadDocument(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('docType') docType: string,
    @Body('docLabel') docLabel: string,
    @CurrentUser() user: any,
  ) {
    if (!file) throw new BadRequestException('Archivo requerido (PDF, JPG o PNG, máx 10 MB)');
    if (!docType) throw new BadRequestException('docType es requerido');
    return this.ordersService.uploadDocument(id, user, file, docType, docLabel ?? docType);
  }

  @Get('quotations/:id/documents')
  getQuotationDocuments(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getDocumentsByQuotation(id, user);
  }

  @Patch('quotations/:id/documents/:docId/status')
  updateQuotationDocumentStatus(
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Body(new ZodValidationPipe(updateQuotationDocumentStatusSchema)) dto: UpdateQuotationDocumentStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.updateQuotationDocumentStatus(id, docId, user, dto);
  }

  @Get('orders/client')
  getClientOrders(@CurrentUser() user: any) {
    return this.ordersService.getClientOrders(user);
  }

  @Get('orders/:id')
  getOrderById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getOrderById(id, user);
  }

  @Get('suborders/provider')
  getProviderSuborders(@CurrentUser() user: any) {
    return this.ordersService.getProviderSuborders(user.partner_id);
  }

  @Get('suborders/:id')
  getSuborderById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.getSuborderById(id, user.partner_id);
  }

  @Patch('suborders/:id/state')
  updateSuborderState(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSuborderStateSchema)) dto: UpdateSuborderStateDto,
    @CurrentUser() user: any,
  ) {
    return this.ordersService.updateSuborderState(id, dto, user.partner_id);
  }

  @Post('quotations/:id/cancel')
  cancelQuotation(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.cancelQuotation(id, user.partner_id);
  }
}
