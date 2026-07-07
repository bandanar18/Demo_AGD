import { Controller, Get, Param, Query } from '@nestjs/common';

import { RequirePermission } from '../../common/rbac/rbac.decorator';
import { CurrentUser, ICurrentUser } from '../../common/auth/current-user.decorator';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermission('res.users', 'read')
  list(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.usersService.list(
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
    );
  }

  @Get(':id')
  @RequirePermission('res.users', 'read')
  byId(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  /** GET /api/v1/users/me/companies — empresas activas del usuario autenticado */
  @Get('me/companies')
  @RequirePermission('res.users', 'read')
  myCompanies(@CurrentUser() actor: ICurrentUser) {
    return this.usersService.getMyCompanies(actor.sub);
  }

  /** GET /api/v1/users/me/memberships — membresías del usuario autenticado */
  @Get('me/memberships')
  @RequirePermission('res.users', 'read')
  myMemberships(@CurrentUser() actor: ICurrentUser) {
    return this.usersService.getMyMemberships(actor.sub);
  }
}
