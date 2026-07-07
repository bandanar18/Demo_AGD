import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'node:crypto';

import { ResUser } from '../users/entities/res-user.entity';
import { ResPartner } from '../users/entities/res-partner.entity';
import { ResGroup } from '../groups/entities/res-group.entity';
import { ResGroupUserRel } from '../groups/entities/res-group-user-rel.entity';
import { AuthRefreshToken } from './entities/auth-refresh-token.entity';
import { LoginDto, RefreshDto, RegisterDto } from './dto/auth.schemas';

export interface JwtAccessPayload {
  sub: string;
  login: string;
  partner_id: string;
  roles: string[];
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  type: 'refresh';
  jti: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(ResUser) private readonly userRepo: Repository<ResUser>,
    @InjectRepository(ResPartner) private readonly partnerRepo: Repository<ResPartner>,
    @InjectRepository(ResGroup) private readonly groupRepo: Repository<ResGroup>,
    @InjectRepository(ResGroupUserRel)
    private readonly groupUserRelRepo: Repository<ResGroupUserRel>,
    @InjectRepository(AuthRefreshToken)
    private readonly refreshRepo: Repository<AuthRefreshToken>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly events: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {}

  async register(dto: RegisterDto, requestMeta: { ip?: string; userAgent?: string }): Promise<TokenPair> {
    const existing = await this.userRepo.findOne({ where: { login: dto.login } });
    if (existing) throw new ConflictException('Login ya registrado.');

    const tokens = await this.dataSource.transaction(async (manager) => {
      const partner = manager.create(ResPartner, {
        name: dto.name,
        email: dto.login,
        vat: dto.vat ?? null,
        phone: dto.phone ?? null,
        companyType: 'person',
        active: true,
      });
      await manager.save(partner);

      const passwordHash = await bcrypt.hash(dto.password, 12);
      const user = manager.create(ResUser, {
        partnerId: partner.id,
        login: dto.login,
        passwordHash,
        languageCode: dto.language_code ?? 'es_VE',
        timezone: dto.timezone ?? 'America/Caracas',
        active: true,
      });
      await manager.save(user);

      // Asignar grupo público por defecto al registrarse
      const defaultGroup = await manager.findOne(ResGroup, {
        where: { name: 'public.registered_unverified' },
      });
      if (defaultGroup) {
        await manager.save(
          manager.create(ResGroupUserRel, {
            groupId: defaultGroup.id,
            userId: user.id,
          }),
        );
      }

      const roles = defaultGroup ? [defaultGroup.name] : [];
      return this.issueTokens(user, roles, requestMeta, manager);
    });

    this.events.emit('auth.user.registered', { login: dto.login });
    return tokens;
  }

  async login(dto: LoginDto, requestMeta: { ip?: string; userAgent?: string }): Promise<TokenPair> {
    const user = await this.userRepo.findOne({ where: { login: dto.login, active: true } });
    if (!user) throw new UnauthorizedException('Credenciales inválidas.');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Credenciales inválidas.');

    await this.userRepo.update({ id: user.id }, { lastLoginAt: new Date() });
    const roles = await this.loadUserRoles(user.id);
    const tokens = await this.issueTokens(user, roles, requestMeta);

    this.events.emit('auth.user.logged_in', { userId: user.id, login: user.login });
    return tokens;
  }

  async refresh(dto: RefreshDto, requestMeta: { ip?: string; userAgent?: string }): Promise<TokenPair> {
    let payload: JwtRefreshPayload;
    try {
      payload = this.jwt.verify<JwtRefreshPayload>(dto.refresh_token, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido o expirado.');
    }

    if (payload.type !== 'refresh') throw new UnauthorizedException('Token no es de refresh.');

    const tokenHash = this.hashToken(dto.refresh_token);
    const stored = await this.refreshRepo.findOne({ where: { tokenHash } });
    if (!stored || stored.revokedAt) {
      throw new UnauthorizedException('Refresh token revocado o no encontrado.');
    }
    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token expirado.');
    }

    const user = await this.userRepo.findOne({ where: { id: payload.sub, active: true } });
    if (!user) throw new UnauthorizedException('Usuario no encontrado o inactivo.');

    const roles = await this.loadUserRoles(user.id);
    const newPair = await this.issueTokens(user, roles, requestMeta);

    // Rotación: revocar el anterior y enlazar
    await this.refreshRepo.update(
      { id: stored.id },
      { revokedAt: new Date(), replacedByTokenHash: this.hashToken(newPair.refresh_token) },
    );

    return newPair;
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(refreshToken);
    await this.refreshRepo.update({ tokenHash }, { revokedAt: new Date() });
  }

  async loadUserRoles(userId: string): Promise<string[]> {
    const rows = await this.groupUserRelRepo
      .createQueryBuilder('rel')
      .innerJoin(ResGroup, 'g', 'g.id = rel.group_id AND g.active = true')
      .where('rel.user_id = :userId', { userId })
      .select('g.name', 'name')
      .getRawMany<{ name: string }>();
    return rows.map((r) => r.name);
  }

  private async issueTokens(
    user: ResUser,
    roles: string[],
    meta: { ip?: string; userAgent?: string },
    manager?: import('typeorm').EntityManager,
  ): Promise<TokenPair> {
    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      login: user.login,
      partner_id: user.partnerId,
      roles,
      type: 'access',
    };
    const accessExpires = this.config.get<string>('jwt.accessExpiresIn', '15m');
    const access_token = this.jwt.sign(accessPayload, {
      secret: this.config.get<string>('jwt.accessSecret'),
      expiresIn: accessExpires,
    });

    const jti = crypto.randomUUID();
    const refreshPayload: JwtRefreshPayload = { sub: user.id, type: 'refresh', jti };
    const refresh_token = this.jwt.sign(refreshPayload, {
      secret: this.config.get<string>('jwt.refreshSecret'),
      expiresIn: this.config.get<string>('jwt.refreshExpiresIn', '7d'),
    });

    const refreshExpiryDays = this.parseDaysFromExpiresIn(
      this.config.get<string>('jwt.refreshExpiresIn', '7d'),
    );

    const refreshEntity = (manager ?? this.refreshRepo.manager).create(AuthRefreshToken, {
      userId: user.id,
      tokenHash: this.hashToken(refresh_token),
      expiresAt: new Date(Date.now() + refreshExpiryDays * 24 * 60 * 60 * 1000),
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ip ?? null,
    });
    await (manager ?? this.refreshRepo.manager).save(refreshEntity);

    return {
      access_token,
      refresh_token,
      expires_in: this.parseSecondsFromExpiresIn(accessExpires),
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private parseSecondsFromExpiresIn(value: string): number {
    const match = /^(\d+)([smhd])$/.exec(value);
    if (!match) return 900;
    const num = parseInt(match[1], 10);
    const unit = match[2];
    const factor = { s: 1, m: 60, h: 3600, d: 86_400 }[unit] ?? 60;
    return num * factor;
  }

  private parseDaysFromExpiresIn(value: string): number {
    const match = /^(\d+)([smhd])$/.exec(value);
    if (!match) return 7;
    const num = parseInt(match[1], 10);
    const unit = match[2];
    const days = { s: num / 86_400, m: num / 1440, h: num / 24, d: num }[unit] ?? num;
    return days;
  }
}
