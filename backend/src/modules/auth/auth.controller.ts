import { Body, Controller, Headers, HttpCode, Ip, Post, Req, UsePipes } from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';

import { Public } from '../../common/auth/public.decorator';
import { CurrentUser, ICurrentUser } from '../../common/auth/current-user.decorator';
import { ZodValidationPipe } from '../../common/zod/zod-validation.pipe';
import { AuthService } from './auth.service';
import {
  LoginDto,
  RefreshDto,
  RegisterDto,
  loginSchema,
  refreshSchema,
  registerSchema,
} from './dto/auth.schemas';

@Throttle({ global: { limit: 10, ttl: 60_000 } })
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(201)
  @UsePipes(new ZodValidationPipe(registerSchema))
  async register(@Body() dto: RegisterDto, @Ip() ip: string, @Headers('user-agent') ua?: string) {
    return this.authService.register(dto, { ip, userAgent: ua });
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @UsePipes(new ZodValidationPipe(loginSchema))
  async login(@Body() dto: LoginDto, @Ip() ip: string, @Headers('user-agent') ua?: string) {
    return this.authService.login(dto, { ip, userAgent: ua });
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @UsePipes(new ZodValidationPipe(refreshSchema))
  async refresh(@Body() dto: RefreshDto, @Ip() ip: string, @Headers('user-agent') ua?: string) {
    return this.authService.refresh(dto, { ip, userAgent: ua });
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Body() body: { refresh_token: string }): Promise<void> {
    if (body?.refresh_token) {
      await this.authService.logout(body.refresh_token);
    }
  }

  @Post('me')
  @HttpCode(200)
  me(@CurrentUser() user: ICurrentUser, @Req() req: Request) {
    return {
      sub: user.sub,
      login: user.login,
      partner_id: user.partner_id,
      roles: user.roles,
      ip: req.ip,
    };
  }
}
