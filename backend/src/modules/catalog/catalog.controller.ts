import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
  UseInterceptors, UploadedFile, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';
import { CatalogService } from './catalog.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { catalogQuerySchema, CatalogQueryDto } from './dto/catalog-query.dto';
import { createServiceSchema, CreateServiceDto } from './dto/create-service.dto';
import { updateServiceSchema, UpdateServiceDto } from './dto/update-service.dto';
import { createCategorySchema, updateCategorySchema, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/auth/optional-jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // ────────────────────────────────────────────────────────────────────────────
  // Endpoints Públicos
  // ────────────────────────────────────────────────────────────────────────────

  @Public()
  @Get('categories')
  getCategories(@Query('all') all?: string) {
    return this.catalogService.getCategories(all === 'true');
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard)
  createCategory(@Body(new ZodValidationPipe(createCategorySchema)) dto: CreateCategoryDto, @CurrentUser() user: ICurrentUser) {
    if (!user.roles?.some((r) => /admin|superadmin/i.test(r))) {
      throw new ForbiddenException('Solo los administradores pueden crear categorías.');
    }
    return this.catalogService.createCategory(dto, user.sub);
  }

  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard)
  updateCategory(@Param('id') id: string, @Body(new ZodValidationPipe(updateCategorySchema)) dto: UpdateCategoryDto, @CurrentUser() user: ICurrentUser) {
    if (!user.roles?.some((r) => /admin|superadmin/i.test(r))) {
      throw new ForbiddenException('Solo los administradores pueden editar categorías.');
    }
    return this.catalogService.updateCategory(id, dto, user.sub);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard)
  deleteCategory(@Param('id') id: string, @CurrentUser() user: ICurrentUser) {
    if (!user.roles?.some((r) => /admin|superadmin/i.test(r))) {
      throw new ForbiddenException('Solo los administradores pueden eliminar categorías.');
    }
    return this.catalogService.deleteCategory(id);
  }

  @Public()
  @Get('hs-codes')
  getHsCodes(@Query('q') query?: string) {
    return this.catalogService.getHsCodes(query);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get('services')
  getServices(@Query(new ZodValidationPipe(catalogQuerySchema)) query: CatalogQueryDto, @CurrentUser() user?: ICurrentUser) {
    return this.catalogService.findAllPublic(query, user?.roles ?? []);
  }

  @Get('services/by-id/:id')
  @UseGuards(JwtAuthGuard)
  getServiceById(@Param('id') id: string, @CurrentUser() user: ICurrentUser) {
    return this.catalogService.findOneById(id, user.partner_id, user.roles);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get('services/:slug')
  getServiceBySlug(@Param('slug') slug: string, @CurrentUser() user?: ICurrentUser) {
    return this.catalogService.findOneBySlug(slug, user?.roles ?? []);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Endpoints Protegidos (Proveedores / Admin)
  // ────────────────────────────────────────────────────────────────────────────

  // Subida de fotos de servicio. Devuelve la ruta relativa servida en /uploads.
  @Post('uploads/image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: join(process.cwd(), 'uploads'),
      filename: (_req, file, cb) => {
        cb(null, `svc-${randomUUID()}${extname(file.originalname).toLowerCase()}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
      cb(null, allowed.includes(extname(file.originalname).toLowerCase()));
    },
  }))
  uploadServiceImage(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Archivo no válido. Usa JPG, PNG, WEBP o GIF (máx. 5 MB).');
    }
    return { url: `/uploads/${file.filename}` };
  }

  @Post('services')
  @UseGuards(JwtAuthGuard)
  createService(@Body(new ZodValidationPipe(createServiceSchema)) dto: CreateServiceDto, @CurrentUser() user: ICurrentUser) {
    return this.catalogService.createService(dto, user.sub);
  }

  @Patch('services/:id')
  @UseGuards(JwtAuthGuard)
  updateService(@Param('id') id: string, @Body(new ZodValidationPipe(updateServiceSchema)) dto: UpdateServiceDto, @CurrentUser() user: ICurrentUser) {
    return this.catalogService.updateService(id, dto, {
      sub: user.sub,
      partnerId: user.partner_id,
      roles: user.roles,
    });
  }
}
