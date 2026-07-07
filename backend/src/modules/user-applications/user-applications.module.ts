import { Module } from '@nestjs/common';
import { UserApplicationsController } from './user-applications.controller';
import { UserApplicationsService } from './user-applications.service';

@Module({
  controllers: [UserApplicationsController],
  providers: [UserApplicationsService],
  exports: [UserApplicationsService],
})
export class UserApplicationsModule {}
