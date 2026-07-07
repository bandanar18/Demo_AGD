import { Module } from '@nestjs/common';
import { MasterDocumentsController } from './master-documents.controller';
import { MasterDocumentsService } from './master-documents.service';

@Module({
  controllers: [MasterDocumentsController],
  providers: [MasterDocumentsService],
  exports: [MasterDocumentsService],
})
export class MasterDocumentsModule {}
