import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface ICurrentUser {
  sub: string;
  login: string;
  partner_id: string;
  roles: string[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ICurrentUser | undefined => {
    const req = ctx.switchToHttp().getRequest();
    return req.user as ICurrentUser | undefined;
  },
);
