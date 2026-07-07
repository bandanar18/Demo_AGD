import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { JwtAccessPayload } from '../auth.service';
import { ICurrentUser } from '../../../common/auth/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.accessSecret') as string,
    });
  }

  async validate(payload: JwtAccessPayload): Promise<ICurrentUser> {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Token no es de acceso.');
    }
    return {
      sub: payload.sub,
      login: payload.login,
      partner_id: payload.partner_id,
      roles: payload.roles ?? [],
    };
  }
}
