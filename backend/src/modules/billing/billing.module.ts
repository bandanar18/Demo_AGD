import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { InvoiceReference } from './entities/invoice-reference.entity';
import { CommissionRule } from './entities/commission-rule.entity';
import { CommissionLine } from './entities/commission-line.entity';
import { PaymentReference } from './entities/payment-reference.entity';
import { Settlement } from './entities/settlement.entity';
import { SettlementLine } from './entities/settlement-line.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InvoiceReference, CommissionRule, CommissionLine, PaymentReference, Settlement, SettlementLine])],
  controllers: [BillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
