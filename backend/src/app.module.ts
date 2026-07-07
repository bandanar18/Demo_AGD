import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import configuration from './config/configuration';
import { typeOrmConfigFactory } from './database/data-source';

import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { GroupsModule } from './modules/groups/groups.module';
import { ConfigParamsModule } from './modules/config-params/config-params.module';
import { HealthModule } from './modules/health/health.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { ProvidersModule } from './modules/providers/providers.module';
import { OrdersModule } from './modules/orders/orders.module';
import { OperationsModule } from './modules/operations/operations.module';
import { TosModule } from './modules/tos/tos.module';
import { WmsModule } from './modules/wms/wms.module';
import { SiduneaModule } from './modules/sidunea/sidunea.module';
import { RiskModule } from './modules/risk/risk.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { BillingModule } from './modules/billing/billing.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ShippingModule } from './modules/shipping/shipping.module';
import { ReportsModule } from './modules/reports/reports.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ChatModule } from './modules/chat/chat.module';
import { UserApplicationsModule } from './modules/user-applications/user-applications.module';
import { MasterDocumentsModule } from './modules/master-documents/master-documents.module';

import { JwtAuthGuard } from './common/auth/jwt-auth.guard';
import { RbacGuard } from './common/rbac/rbac.guard';
import { AuditInterceptor } from './common/audit/audit.interceptor';
import { AuditModule } from './common/audit/audit.module';
import { RbacModule } from './common/rbac/rbac.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: typeOrmConfigFactory,
    }),
    EventEmitterModule.forRoot({
      wildcard: true,
      maxListeners: 50,
      verboseMemoryLeak: true,
    }),
    ThrottlerModule.forRoot([
      { name: 'global', ttl: 60_000, limit: 120 },
    ]),
    AuditModule,
    RbacModule,
    AuthModule,
    UsersModule,
    GroupsModule,
    ConfigParamsModule,
    ReportsModule,
    NotificationsModule,
    HealthModule,
    // Phase 2 — Catalog & Marketplace
    CatalogModule,
    // Phase 1 — Identity & Actors
    CompaniesModule,
    ProvidersModule,
    // Phase 3 — Orders
    OrdersModule,
    // Phase 4 — Operations (Cases and Documents)
    OperationsModule,
    // Phase 5 — TOS (Terminal Operating System)
    TosModule,
    // Phase 6 — WMS (Warehouse Management System)
    WmsModule,
    // Phase 7 — SIDUNEA Governance
    SiduneaModule,
    // Phase 8 — Control & Risk Engine
    RiskModule,
    // Phase 9 — Odoo Billing
    BillingModule,
    // Phase 10 — Control Tower
    AnalyticsModule,
    // Phase 7b — Shipping / Naviera / Consolidador
    ShippingModule,
    // Phase 12 — Live Chat
    ChatModule,
    UserApplicationsModule,
    MasterDocumentsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
