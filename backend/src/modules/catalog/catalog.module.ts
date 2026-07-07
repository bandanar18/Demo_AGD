import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';
import { ProductCategory } from './entities/product-category.entity';
import { ProductTemplate } from './entities/product-template.entity';
import { Uom } from './entities/uom.entity';
import { UomCategory } from './entities/uom-category.entity';
import { LogisticsService } from './entities/logistics-service.entity';
import { ServiceCategory } from './entities/service-category.entity';
import { ServiceRate } from './entities/service-rate.entity';
import { ServiceRequirement } from './entities/service-requirement.entity';
import { ServiceDocInput } from './entities/service-doc-input.entity';
import { ServiceDocStatus } from './entities/service-doc-status.entity';
import { ServiceDeliverable } from './entities/service-deliverable.entity';
import { HsCode } from './entities/hs-code.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductCategory,
      ProductTemplate,
      Uom,
      UomCategory,
      LogisticsService,
      ServiceCategory,
      ServiceRate,
      ServiceRequirement,
      ServiceDocInput,
      ServiceDocStatus,
      ServiceDeliverable,
      HsCode,
    ]),
  ],
  controllers: [CatalogController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
