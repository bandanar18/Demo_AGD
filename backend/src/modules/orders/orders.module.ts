import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { LogisticsCart } from './entities/cart.entity';
import { LogisticsCartLine } from './entities/cart-line.entity';
import { Quotation } from './entities/quotation.entity';
import { QuotationLine } from './entities/quotation-line.entity';
import { LogisticsOrder } from './entities/logistics-order.entity';
import { LogisticsOrderLine } from './entities/logistics-order-line.entity';
import { ProviderSuborder } from './entities/provider-suborder.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LogisticsCart,
      LogisticsCartLine,
      Quotation,
      QuotationLine,
      LogisticsOrder,
      LogisticsOrderLine,
      ProviderSuborder,
    ]),
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
