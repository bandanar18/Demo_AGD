import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { randomUUID } from 'crypto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { UserApplicationsService } from './user-applications.service';
import {
  createUserApplicationSchema,
  CreateUserApplicationDto,
  reviewApplicationSchema,
  ReviewApplicationDto,
  reviewDocumentSchema,
  ReviewDocumentDto,
  updateUserApplicationSchema,
  UpdateUserApplicationDto,
} from './dto/user-application.dto';

const applicationDocsDir = join(process.cwd(), 'uploads', 'user-applications');
mkdirSync(applicationDocsDir, { recursive: true });

const storage = diskStorage({
  destination: applicationDocsDir,
  filename: (_, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
});

const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const allowedExts = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

function isAllowedFile(file: { mimetype: string; originalname: string }) {
  if (allowedMimes.includes(file.mimetype)) return true;
  return allowedExts.includes(extname(file.originalname).toLowerCase());
}

@Controller('user-applications')
export class UserApplicationsController {
  constructor(private readonly service: UserApplicationsService) {}

  @Get('requirements')
  getAllRequirements() {
    return this.service.getRequirements();
  }

  @Get('requirements/:profileKey')
  getRequirements(@Param('profileKey') profileKey: string) {
    return this.service.getRequirements(profileKey);
  }

  @Post()
  create(@CurrentUser() user: any, @Body(new ZodValidationPipe(createUserApplicationSchema)) dto: CreateUserApplicationDto) {
    return this.service.create(user, dto);
  }

  @Get('me')
  mine(@CurrentUser() user: any) {
    return this.service.findMine(user);
  }

  @Get()
  all(@CurrentUser() user: any) {
    return this.service.findAll(user);
  }

  @Get(':id')
  one(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.findOne(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserApplicationSchema)) dto: UpdateUserApplicationDto,
  ) {
    return this.service.update(user, id, dto);
  }

  @Post(':id/submit')
  submit(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.submit(user, id);
  }

  @Post(':id/documents')
  @UseInterceptors(FileInterceptor('file', {
    storage,
    fileFilter: (_, file, cb) => cb(null, isAllowedFile(file)),
    limits: { fileSize: 10 * 1024 * 1024 },
  }))
  uploadDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('documentType') documentType: string,
    @Body('label') label?: string,
  ) {
    if (!file) throw new BadRequestException('Archivo requerido (PDF, JPG o PNG, máx 10 MB)');
    if (!documentType) throw new BadRequestException('documentType es requerido');
    return this.service.uploadDocument(user, id, file, documentType, label);
  }

  @Patch(':id/review')
  review(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewApplicationSchema)) dto: ReviewApplicationDto,
  ) {
    return this.service.review(user, id, dto);
  }

  @Patch(':id/documents/:docId/status')
  reviewDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Body(new ZodValidationPipe(reviewDocumentSchema)) dto: ReviewDocumentDto,
  ) {
    return this.service.reviewDocument(user, id, docId, dto);
  }
}
