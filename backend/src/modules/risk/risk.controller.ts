import { Controller, Get, Post, Body, Param, UseGuards, UsePipes } from '@nestjs/common';
import { RiskService } from './risk.service';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { resolveAlertSchema, ResolveAlertDto } from './dto/risk.dto';

@Controller('risk')
@UseGuards(JwtAuthGuard)
export class RiskController {
  constructor(private readonly riskService: RiskService) {}

  @Get('alerts')
  getAlerts() {
    return this.riskService.getActiveAlerts();
  }

  @Post('operations/:id/evaluate')
  evaluateOperation(@Param('id') operationId: string) {
    return this.riskService.evaluateOperation(operationId);
  }

  @Post('alerts/:id/resolve')
  @UsePipes(new ZodValidationPipe(resolveAlertSchema))
  resolveAlert(
    @Param('id') alertId: string,
    @Body() dto: ResolveAlertDto,
    @CurrentUser() user: any
  ) {
    return this.riskService.resolveAlert(alertId, user.id, dto);
  }
}
