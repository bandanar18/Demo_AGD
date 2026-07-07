import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OperationsService } from './operations.service';
import { OperationsController } from './operations.controller';
import { LogisticsCase } from './entities/logistics-case.entity';
import { ImportOperation } from './entities/import-operation.entity';
import { ExportOperation } from './entities/export-operation.entity';
import { CaseTimelineEvent } from './entities/case-timeline-event.entity';
import { CaseSemaphore } from './entities/case-semaphore.entity';
import { SoftLock } from './entities/soft-lock.entity';
import { DocumentChecklist } from './entities/document-checklist.entity';
import { CustomsDocument } from './entities/customs-document.entity';
import { ReceptionAct } from './entities/reception-act.entity';
import { DiscrepancyMatrix } from './entities/discrepancy-matrix.entity';
import { DiscrepancyItem } from './entities/discrepancy-item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LogisticsCase,
      ImportOperation,
      ExportOperation,
      CaseTimelineEvent,
      CaseSemaphore,
      SoftLock,
      DocumentChecklist,
      CustomsDocument,
      ReceptionAct,
      DiscrepancyMatrix,
      DiscrepancyItem,
    ]),
  ],
  controllers: [OperationsController],
  providers: [OperationsService],
  exports: [OperationsService],
})
export class OperationsModule {}
