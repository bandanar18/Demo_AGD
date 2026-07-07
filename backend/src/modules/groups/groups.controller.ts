import { Controller, Get, Query } from '@nestjs/common';

import { RequirePermission } from '../../common/rbac/rbac.decorator';
import { GroupsService } from './groups.service';

@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Get()
  @RequirePermission('res.groups', 'read')
  list(@Query('category') category?: string) {
    return this.groupsService.list(category);
  }
}
