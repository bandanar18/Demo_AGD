import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../../common/audit/audit.module';
import { RbacModule } from '../../common/rbac/rbac.module';
import { Company } from './entities/company.entity';
import { CompanyMembership } from './entities/company-membership.entity';
import { CompanyInvitation } from './entities/company-invitation.entity';
import { CompaniesService } from './companies.service';
import { CompaniesController } from './companies.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Company, CompanyMembership, CompanyInvitation]),
    AuditModule,
    RbacModule,
  ],
  controllers: [CompaniesController],
  providers: [CompaniesService],
  exports: [CompaniesService, TypeOrmModule],
})
export class CompaniesModule {}
