import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShippingService } from './shipping.service';
import { ShippingController } from './shipping.controller';
import { Vessel } from '../sidunea/entities/vessel.entity';
import { Voyage } from '../sidunea/entities/voyage.entity';
import { SiduneaStatusLog } from '../sidunea/entities/sidunea-status-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Vessel, Voyage, SiduneaStatusLog])],
  controllers: [ShippingController],
  providers: [ShippingService],
  exports: [ShippingService],
})
export class ShippingModule {}
