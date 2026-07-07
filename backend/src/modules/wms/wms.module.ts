import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WmsService } from './wms.service';
import { WmsController } from './wms.controller';
import { AgdZone } from './entities/agd-zone.entity';
import { AgdLocation } from './entities/agd-location.entity';
import { AgdInventory } from './entities/agd-inventory.entity';
import { ScaleTicket } from './entities/scale-ticket.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgdZone, AgdLocation, AgdInventory, ScaleTicket, InventoryMovement]),
  ],
  controllers: [WmsController],
  providers: [WmsService],
  exports: [WmsService],
})
export class WmsModule {}
