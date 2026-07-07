import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { ImportOperation } from '../operations/entities/import-operation.entity';
import { InvoiceReference } from '../billing/entities/invoice-reference.entity';
import { AgdInventory } from '../wms/entities/agd-inventory.entity';
import { RiskAlertDb } from '../risk/entities/risk-alert.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImportOperation, InvoiceReference, AgdInventory, RiskAlertDb]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
