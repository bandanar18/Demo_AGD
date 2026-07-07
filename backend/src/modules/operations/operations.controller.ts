import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';
import { OperationsService } from './operations.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { validateDocumentSchema, ValidateDocumentDto } from './dto/operations.dto';

@Controller('operations')
@UseGuards(JwtAuthGuard)
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  // --- Expediente Maestro (Cases) ---
  @Get('cases')
  getClientCases(@CurrentUser() user: any) {
    return this.operationsService.getClientCases(user);
  }

  @Get('cases/:id')
  getCaseById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.operationsService.getCaseById(parseInt(id, 10), user);
  }

  // --- Import / Export Operations ---
  @Get('import')
  getImportOperations(@CurrentUser() user: any) {
    return this.operationsService.getClientOperations(user, 'import');
  }

  @Get('export')
  getExportOperations(@CurrentUser() user: any) {
    return this.operationsService.getClientOperations(user, 'export');
  }

  @Get(':id')
  getOperationById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.operationsService.getOperationById(id, user);
  }

  // --- Documents ---
  @Post(':id/documents/:docId')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: join(process.cwd(), 'uploads'),
      filename: (_req, file, cb) => {
        cb(null, `${randomUUID()}${extname(file.originalname)}`);
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
      cb(null, allowed.includes(extname(file.originalname).toLowerCase()));
    },
  }))
  uploadDocument(
    @Param('id') id: string,
    @Param('docId') docId: string,
    @UploadedFile() file: any,
  ) {
    return this.operationsService.uploadDocument(id, docId, file);
  }

  @Patch(':id/documents/:docId/validate')
  validateDocument(
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Body(new ZodValidationPipe(validateDocumentSchema)) dto: ValidateDocumentDto,
    @CurrentUser() user: any,
  ) {
    return this.operationsService.validateDocument(id, docId, user.id, dto);
  }

  @Patch(':id/hs-code')
  assignHsCode(
    @Param('id') id: string,
    @Body('hsCodeId') hsCodeId: number
  ) {
    return this.operationsService.assignHsCode(id, hsCodeId);
  }

  // --- Discrepancy Matrix ---
  @Get('discrepancies/matrices')
  getDiscrepancyMatrices() {
    return this.operationsService.getDiscrepancyMatrices();
  }

  @Get('discrepancies/matrices/:id')
  getDiscrepancyMatrixById(@Param('id') id: string) {
    return this.operationsService.getDiscrepancyMatrixById(parseInt(id, 10));
  }

  @Post('discrepancies/matrices')
  createDiscrepancyMatrix(@Body() dto: any, @CurrentUser() user: any) {
    return this.operationsService.createDiscrepancyMatrix(dto, user.id);
  }

  @Patch('discrepancies/matrices/:id/status')
  updateDiscrepancyMatrixStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.operationsService.updateDiscrepancyMatrixStatus(parseInt(id, 10), status);
  }

  @Post('discrepancies/matrices/:id/items')
  addDiscrepancyItem(@Param('id') id: string, @Body() dto: any) {
    return this.operationsService.addDiscrepancyItem(parseInt(id, 10), dto);
  }
}
