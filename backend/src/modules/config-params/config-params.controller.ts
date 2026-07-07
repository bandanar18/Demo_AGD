import { Controller, Get, Query } from '@nestjs/common';

import { RequirePermission } from '../../common/rbac/rbac.decorator';
import { ConfigParamsService } from './config-params.service';

@Controller('config-params')
export class ConfigParamsController {
  constructor(private readonly service: ConfigParamsService) {}

  @Get()
  @RequirePermission('ir.config_parameter', 'read')
  list(@Query('prefix') prefix?: string) {
    return this.service.listParams(prefix);
  }

  @Get('flags')
  @RequirePermission('marketplace.feature_flag', 'read')
  listFlags() {
    return this.service.listFlags();
  }
}
