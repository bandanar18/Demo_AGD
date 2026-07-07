import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { CurrentUser } from '../../common/auth/current-user.decorator';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  getDashboard(@CurrentUser() user: any) {
    return this.analyticsService.getGlobalDashboardMetrics(user.partner_id);
  }

  @Get('audit-logs')
  getAuditLogs(@Query('search') search?: string, @Query('limit') limit?: string) {
    return this.analyticsService.getAuditLogs(search, limit ? parseInt(limit, 10) : 50);
  }
}
