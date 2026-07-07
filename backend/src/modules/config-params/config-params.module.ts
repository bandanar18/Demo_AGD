import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { IrConfigParameter } from './entities/ir-config-parameter.entity';
import { FeatureFlag } from './entities/feature-flag.entity';
import { ConfigParamsController } from './config-params.controller';
import { ConfigParamsService } from './config-params.service';

@Module({
  imports: [TypeOrmModule.forFeature([IrConfigParameter, FeatureFlag])],
  controllers: [ConfigParamsController],
  providers: [ConfigParamsService],
  exports: [ConfigParamsService],
})
export class ConfigParamsModule {}
