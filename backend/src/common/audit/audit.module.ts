import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MarketplaceAuditLog } from './entities/audit-log.entity';
import { AuditService } from './audit.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([MarketplaceAuditLog])],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
