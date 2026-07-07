import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

import { ResPartner } from '../modules/users/entities/res-partner.entity';
import { ResUser } from '../modules/users/entities/res-user.entity';
import { ResGroup } from '../modules/groups/entities/res-group.entity';
import { ResGroupUserRel } from '../modules/groups/entities/res-group-user-rel.entity';
import { IrModelAccess } from '../common/rbac/entities/ir-model-access.entity';
import { IrRule } from '../common/rbac/entities/ir-rule.entity';
import { IrConfigParameter } from '../modules/config-params/entities/ir-config-parameter.entity';
import { AuthRefreshToken } from '../modules/auth/entities/auth-refresh-token.entity';
import { MarketplaceAuditLog } from '../common/audit/entities/audit-log.entity';
import { FeatureFlag } from '../modules/config-params/entities/feature-flag.entity';

// Catalog
import { LogisticsService } from '../modules/catalog/entities/logistics-service.entity';
import { ServiceCategory } from '../modules/catalog/entities/service-category.entity';
import { ServiceRate } from '../modules/catalog/entities/service-rate.entity';
import { ServiceRequirement } from '../modules/catalog/entities/service-requirement.entity';
import { ServiceDocInput } from '../modules/catalog/entities/service-doc-input.entity';
import { ServiceDocStatus } from '../modules/catalog/entities/service-doc-status.entity';
import { ServiceDeliverable } from '../modules/catalog/entities/service-deliverable.entity';
import { ProductTemplate } from '../modules/catalog/entities/product-template.entity';
import { ProductCategory } from '../modules/catalog/entities/product-category.entity';
import { Uom } from '../modules/catalog/entities/uom.entity';
import { UomCategory } from '../modules/catalog/entities/uom-category.entity';

// Orders
import { LogisticsCart } from '../modules/orders/entities/cart.entity';
import { LogisticsCartLine } from '../modules/orders/entities/cart-line.entity';
import { Quotation } from '../modules/orders/entities/quotation.entity';
import { QuotationLine } from '../modules/orders/entities/quotation-line.entity';
import { LogisticsOrder } from '../modules/orders/entities/logistics-order.entity';
import { LogisticsOrderLine } from '../modules/orders/entities/logistics-order-line.entity';
import { ProviderSuborder } from '../modules/orders/entities/provider-suborder.entity';

// Providers
import { Provider } from '../modules/providers/entities/provider.entity';
import { ProviderProfile } from '../modules/providers/entities/provider-profile.entity';
import { ProviderVerification } from '../modules/providers/entities/provider-verification.entity';
import {
  AgdProfile,
  CarrierProfile,
  CustomsAgentProfile,
  ConsolidatorProfile,
  ShippingLineProfile,
} from '../modules/providers/entities/specialized-profiles.entity';

// Operations (Expediente Maestro)
import { LogisticsCase } from '../modules/operations/entities/logistics-case.entity';
import { ImportOperation } from '../modules/operations/entities/import-operation.entity';
import { ExportOperation } from '../modules/operations/entities/export-operation.entity';
import { CaseTimelineEvent } from '../modules/operations/entities/case-timeline-event.entity';
import { CaseSemaphore } from '../modules/operations/entities/case-semaphore.entity';
import { SoftLock } from '../modules/operations/entities/soft-lock.entity';
import { DocumentChecklist } from '../modules/operations/entities/document-checklist.entity';
import { CustomsDocument } from '../modules/operations/entities/customs-document.entity';
import { ReceptionAct } from '../modules/operations/entities/reception-act.entity';

// Billing
import { InvoiceReference } from '../modules/billing/entities/invoice-reference.entity';
import { CommissionRule } from '../modules/billing/entities/commission-rule.entity';
import { CommissionLine } from '../modules/billing/entities/commission-line.entity';
import { PaymentReference } from '../modules/billing/entities/payment-reference.entity';

// TOS + Transport
import { TransportOrder } from '../modules/tos/entities/transport-order.entity';
import { TransportTracking } from '../modules/tos/entities/transport-tracking.entity';
import { GateControl } from '../modules/tos/entities/gate-control.entity';
import { Vehicle } from '../modules/tos/entities/vehicle.entity';
import { Driver } from '../modules/tos/entities/driver.entity';
import { TosSlot } from '../modules/tos/entities/tos-slot.entity';
import { TosAppointment } from '../modules/tos/entities/tos-appointment.entity';

// WMS
import { AgdZone } from '../modules/wms/entities/agd-zone.entity';
import { AgdLocation } from '../modules/wms/entities/agd-location.entity';
import { AgdInventory } from '../modules/wms/entities/agd-inventory.entity';
import { ScaleTicket } from '../modules/wms/entities/scale-ticket.entity';
import { InventoryMovement } from '../modules/wms/entities/inventory-movement.entity';

// SIDUNEA
import { SiduneaReference } from '../modules/sidunea/entities/sidunea-reference.entity';

// Risk
import { RiskAlertDb } from '../modules/risk/entities/risk-alert.entity';

// Settlements
import { Settlement }     from '../modules/billing/entities/settlement.entity';
import { SettlementLine } from '../modules/billing/entities/settlement-line.entity';

// Chat
import { ChatRoom }    from '../modules/chat/entities/chat-room.entity';
import { ChatMessage } from '../modules/chat/entities/chat-message.entity';

export const ALL_ENTITIES = [
  // Core identity
  ResPartner,
  ResUser,
  ResGroup,
  ResGroupUserRel,
  // RBAC
  IrModelAccess,
  IrRule,
  // Config
  IrConfigParameter,
  FeatureFlag,
  // Auth
  AuthRefreshToken,
  // Audit
  MarketplaceAuditLog,
  // Catalog
  LogisticsService,
  ServiceCategory,
  ServiceRate,
  ServiceRequirement,
  ServiceDocInput,
  ServiceDocStatus,
  ServiceDeliverable,
  ProductTemplate,
  ProductCategory,
  Uom,
  UomCategory,
  // Orders
  LogisticsCart,
  LogisticsCartLine,
  Quotation,
  QuotationLine,
  LogisticsOrder,
  LogisticsOrderLine,
  ProviderSuborder,
  // Providers
  Provider,
  ProviderProfile,
  ProviderVerification,
  AgdProfile,
  CarrierProfile,
  CustomsAgentProfile,
  ConsolidatorProfile,
  ShippingLineProfile,
  // Operations (Expediente Maestro)
  LogisticsCase,
  ImportOperation,
  ExportOperation,
  CaseTimelineEvent,
  CaseSemaphore,
  SoftLock,
  DocumentChecklist,
  CustomsDocument,
  ReceptionAct,
  // Billing
  InvoiceReference,
  CommissionRule,
  CommissionLine,
  PaymentReference,
  Settlement,
  SettlementLine,
  // TOS + Transport
  TransportOrder,
  TransportTracking,
  GateControl,
  Vehicle,
  Driver,
  TosSlot,
  TosAppointment,
  // WMS
  AgdZone,
  AgdLocation,
  AgdInventory,
  ScaleTicket,
  InventoryMovement,
  // SIDUNEA
  SiduneaReference,
  // Risk
  RiskAlertDb,
  // Chat
  ChatRoom,
  ChatMessage,
];

export const typeOrmConfigFactory = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('database.host'),
  port: config.get<number>('database.port'),
  database: config.get<string>('database.database'),
  username: config.get<string>('database.user') || 'agd_user',
  password: String(config.get('database.password') || 'agd_password'),
  entities: ALL_ENTITIES,
  synchronize: false,
  migrationsRun: false,
  logging: config.get<string>('app.env') === 'development' ? ['error', 'warn'] : ['error'],
  extra: {
    max: 20,
    idleTimeoutMillis: 30_000,
  },
});

typeOrmConfigFactory.inject = [ConfigService];
