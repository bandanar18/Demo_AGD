import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ResUser } from '../users/entities/res-user.entity';
import { ResPartner } from '../users/entities/res-partner.entity';
import { ResGroup } from '../groups/entities/res-group.entity';
import { ResGroupUserRel } from '../groups/entities/res-group-user-rel.entity';
import { AuthRefreshToken } from './entities/auth-refresh-token.entity';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.accessSecret'),
        signOptions: { expiresIn: config.get<string>('jwt.accessExpiresIn', '15m') },
      }),
    }),
    TypeOrmModule.forFeature([
      ResUser,
      ResPartner,
      ResGroup,
      ResGroupUserRel,
      AuthRefreshToken,
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
