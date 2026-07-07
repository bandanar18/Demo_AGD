import { BadRequestException, Body, Controller, Get, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { randomUUID } from 'crypto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { createMasterDocumentSchema, CreateMasterDocumentDto, reviewMasterDocumentSchema, ReviewMasterDocumentDto } from './dto/master-document.dto';
import { MasterDocumentsService } from './master-documents.service';

const uploadDir = join(process.cwd(), 'uploads', 'master-documents');
mkdirSync(uploadDir, { recursive: true });

const storage = diskStorage({
  destination: uploadDir,
  filename: (_, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
});

const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const allowedExts = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

@Controller('master-documents')
export class MasterDocumentsController {
  constructor(private readonly service: MasterDocumentsService) {}

  @Get()
  list(@CurrentUser() user: any) {
    return this.service.list(user);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', {
    storage,
    fileFilter: (_, file, cb) => cb(null, allowedMimes.includes(file.mimetype) || allowedExts.includes(extname(file.originalname).toLowerCase())),
    limits: { fileSize: 10 * 1024 * 1024 },
  }))
  create(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Body(new ZodValidationPipe(createMasterDocumentSchema)) dto: CreateMasterDocumentDto,
  ) {
    if (!file) throw new BadRequestException('Archivo requerido (PDF, JPG o PNG, máx 10 MB)');
    return this.service.create(user, dto, file);
  }

  @Patch(':id/review')
  review(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewMasterDocumentSchema)) dto: ReviewMasterDocumentDto,
  ) {
    return this.service.review(user, id, dto);
  }
}
