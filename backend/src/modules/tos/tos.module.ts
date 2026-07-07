import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TosService } from './tos.service';
import { TosController } from './tos.controller';
import { TransportOrder } from './entities/transport-order.entity';
import { TransportTracking } from './entities/transport-tracking.entity';
import { GateControl } from './entities/gate-control.entity';
import { Vehicle } from './entities/vehicle.entity';
import { Driver } from './entities/driver.entity';
import { TosSlot } from './entities/tos-slot.entity';
import { TosAppointment } from './entities/tos-appointment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TransportOrder, 
      TransportTracking, 
      GateControl, 
      Vehicle, 
      Driver, 
      TosSlot, 
      TosAppointment
    ])
  ],
  controllers: [TosController],
  providers: [TosService],
  exports: [TosService],
})
export class TosModule {}
