import { Controller, Get, Post, Body, Param, UseGuards, UsePipes } from '@nestjs/common';
import { SiduneaService } from './sidunea.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { registerReferenceSchema, RegisterReferenceDto } from './dto/sidunea.dto';

@Controller('sidunea')
@UseGuards(JwtAuthGuard)
export class SiduneaController {
  constructor(private readonly siduneaService: SiduneaService) {}

  @Get('operations/:operationId/references')
  getReferences(@Param('operationId') operationId: string) {
    return this.siduneaService.getReferencesByOperation(operationId);
  }

  @Post('references')
  @UsePipes(new ZodValidationPipe(registerReferenceSchema))
  registerReference(@Body() dto: RegisterReferenceDto, @CurrentUser() user: any) {
    return this.siduneaService.registerReference(user.partner_id, user.id, dto);
  }
}
