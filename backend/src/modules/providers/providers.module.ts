import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../../common/audit/audit.module';
import { RbacModule } from '../../common/rbac/rbac.module';
import { Provider } from './entities/provider.entity';
import { ProviderProfile } from './entities/provider-profile.entity';
import { ProviderVerification } from './entities/provider-verification.entity';
import {
  AgdProfile,
  CarrierProfile,
  CustomsAgentProfile,
  ConsolidatorProfile,
  ShippingLineProfile,
} from './entities/specialized-profiles.entity';
import { ProvidersService } from './providers.service';
import { ProvidersController } from './providers.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Provider,
      ProviderProfile,
      ProviderVerification,
      AgdProfile,
      CarrierProfile,
      CustomsAgentProfile,
      ConsolidatorProfile,
      ShippingLineProfile,
    ]),
    AuditModule,
    RbacModule,
  ],
  controllers: [ProvidersController],
  providers: [ProvidersService],
  exports: [ProvidersService, TypeOrmModule],
})
export class ProvidersModule {}
