import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ICurrentUser } from '../auth/current-user.decorator';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';
import { RBAC_METADATA_KEY, RbacRequirement } from './rbac.decorator';
import { RbacService } from './rbac.service';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbac: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requirement = this.reflector.getAllAndOverride<RbacRequirement | undefined>(
      RBAC_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requirement) return true; // sin @RequirePermission, solo exige JWT (resuelto por JwtAuthGuard)

    const req = context.switchToHttp().getRequest();
    const user = req.user as ICurrentUser | undefined;
    if (!user) throw new ForbiddenException('Sesión no encontrada.');

    const allowed = await this.rbac.hasPermission(user.roles, requirement.model, requirement.permission);
    if (!allowed) {
      throw new ForbiddenException(
        `Acceso denegado: ${requirement.permission} en ${requirement.model}.`,
      );
    }
    return true;
  }
}
