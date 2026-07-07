import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';


import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import {
  CustomsAgentDashboard,
  WarehouseDashboard,
  ContainerYardDashboard,
  TransportDashboard,
  PortDashboard,
  ProviderDashboard,
  RiskAuditorDashboard,
  FinanceDashboard,
} from '@/features/dashboard/RoleDashboards';
import { DashboardLayout } from '@/app/DashboardLayout';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { canAccessDashboardPath, isFinalClientUser, getRoleProfile } from '@/lib/auth/access';
import { useAuthStore } from '@/lib/auth/auth.store';

// Phase 1 — Companies
import { CompanyListPage }     from '@/features/companies/pages/CompanyListPage';
import { CompanyRegisterPage } from '@/features/companies/pages/CompanyRegisterPage';
import { CompanyDetailPage }   from '@/features/companies/pages/CompanyDetailPage';

// Phase 1 — Providers
import { ProviderListPage }     from '@/features/providers/pages/ProviderListPage';
import { ProviderRegisterPage } from '@/features/providers/pages/ProviderRegisterPage';
import { ProviderDetailPage }   from '@/features/providers/pages/ProviderDetailPage';
import { ProviderVerificationPage } from '@/features/providers/pages/ProviderVerificationPage';

// Phase 2 — Catalog
import { PublicMarketplacePage } from '@/features/catalog/pages/PublicMarketplacePage';
import { ServiceDetailPage }     from '@/features/catalog/pages/ServiceDetailPage';
import { ProviderServicesPage }  from '@/features/catalog/pages/ProviderServicesPage';
import { PublishServicePage }    from '@/features/catalog/pages/PublishServicePage';
import { EditServicePage }       from '@/features/catalog/pages/EditServicePage';

// Phase 3 — Orders
import { CartPage }                from '@/features/orders/pages/CartPage';
import { ClientQuotationsPage }    from '@/features/orders/pages/ClientQuotationsPage';
import { ProviderQuotationsPage }  from '@/features/orders/pages/ProviderQuotationsPage';
import { OrderDetailPage }         from '@/features/orders/pages/OrderDetailPage';
import { RequestQuotationPage }    from '@/features/orders/pages/RequestQuotationPage';
import { OrdersListPage }          from '@/features/orders/pages/OrdersListPage';

// Phase 4 — Operations
import { OperationsListPage } from '@/features/operations/pages/OperationsListPage';
import { OperationDetailPage } from '@/features/operations/pages/OperationDetailPage';
import { DiscrepancyMatrixListPage } from '@/features/operations/pages/DiscrepancyMatrixListPage';
import { DiscrepancyMatrixDetailPage } from '@/features/operations/pages/DiscrepancyMatrixDetailPage';
import { CaseDetailPage } from '@/features/operations/pages/CaseDetailPage';

// Phase 5 — TOS
import { TransportRegistryPage }   from '@/features/tos/pages/TransportRegistryPage';
import { AppointmentsPage }        from '@/features/tos/pages/AppointmentsPage';
import { BookAppointmentPage }     from '@/features/tos/pages/BookAppointmentPage';
import { GateControlScannerPage }  from '@/features/tos/pages/GateControlScannerPage';
import { TransportTrackingPage }   from '@/features/tos/pages/TransportTrackingPage';

// Phase 6 — WMS
import { LocationsMapPage }       from '@/features/wms/pages/LocationsMapPage';
import { WeighingStationPage }    from '@/features/wms/pages/WeighingStationPage';
import { InventoryDashboardPage } from '@/features/wms/pages/InventoryDashboardPage';
import { ContainerYardPage } from '@/features/yard/ContainerYardPage';

// Phase 7 — SIDUNEA
import { SiduneaMirrorPage }      from '@/features/sidunea/pages/SiduneaMirrorPage';

// Phase 8 — Control & Risk Engine
import { RiskDashboardPage }      from '@/features/risk/pages/RiskDashboardPage';

// Phase 9 — Finance & Billing
import { FinanceDashboardPage } from '@/features/billing/pages/FinanceDashboardPage';
import { PaymentManagerPage }  from '@/features/billing/pages/PaymentManagerPage';
import { SettlementsPage }     from '@/features/billing/pages/SettlementsPage';

// Phase 10 — CRM & Notifications
import { AnalyticsDashboardPage } from '@/features/analytics/pages/AnalyticsDashboardPage';

// TOS — Slot Admin
import { SlotAdminPage }          from '@/features/tos/pages/SlotAdminPage';

// Phase 7 — Shipping
import { VesselManagerPage } from '@/features/shipping/pages/VesselManagerPage';
import { VoyageManagerPage } from '@/features/shipping/pages/VoyageManagerPage';

// Phase 11 — Admin
import { SuperadminDashboardPage } from '@/features/admin/pages/SuperadminDashboardPage';
import { AdminUsersPage }          from '@/features/admin/pages/AdminUsersPage';
import { AdminCategoriesPage }     from '@/features/admin/pages/AdminCategoriesPage';

import { ClientDashboardPage } from '@/features/client/ClientDashboardPage';
import { ClientProfilePage } from '@/features/client/ClientProfilePage';
import { ClientHelpPage } from '@/features/client/ClientHelpPage';
import { ClientServicesPage } from '@/features/client/ClientServicesPage';
import { UserApplicationsPage } from '@/features/user-applications/UserApplicationsPage';
import { AdminUserApplicationsPage } from '@/features/user-applications/AdminUserApplicationsPage';
import { MasterDocumentsPage } from '@/features/master-documents/MasterDocumentsPage';

function ProtectedDashboard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);

  if (accessToken && !canAccessDashboardPath(user, location.pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

function OrdersOrClientServices() {
  const user = useAuthStore((state) => state.user);
  if (isFinalClientUser(user)) return <ClientServicesPage />;
  return <OrdersListPage />;
}

function DashboardEntryPage() {
  const user = useAuthStore((state) => state.user);
  if (isFinalClientUser(user)) return <ClientDashboardPage />;
  const profile = getRoleProfile(user);
  switch (profile) {
    case 'customs':   return <CustomsAgentDashboard />;
    case 'yard':      return <ContainerYardDashboard />;
    case 'warehouse': return <WarehouseDashboard />;
    case 'transport': return <TransportDashboard />;
    case 'port':      return <PortDashboard />;
    case 'provider':  return <ProviderDashboard />;
    case 'risk':      return <RiskAuditorDashboard />;
    case 'finance':   return <FinanceDashboard />;
    default:          return <DashboardPage />;
  }
}

export function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      
      {/* Public — Phase 2: Marketplace */}
      <Route path="/marketplace" element={<PublicMarketplacePage />} />
      <Route path="/marketplace/services/:slug" element={<ServiceDetailPage />} />
      <Route path="/marketplace/cotizar" element={
        <ProtectedRoute><RequestQuotationPage /></ProtectedRoute>
      } />

      {/* Protected — Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedDashboard>
            <DashboardEntryPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/profile"
        element={
          <ProtectedDashboard>
            <ClientProfilePage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/help"
        element={
          <ProtectedDashboard>
            <ClientHelpPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/applications"
        element={
          <ProtectedDashboard>
            <UserApplicationsPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/documents"
        element={
          <ProtectedDashboard>
            <MasterDocumentsPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 1: Companies */}
      <Route
        path="/companies"
        element={
          <ProtectedDashboard>
            <CompanyListPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/companies/new"
        element={
          <ProtectedDashboard>
            <CompanyRegisterPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/companies/:id"
        element={
          <ProtectedDashboard>
            <CompanyDetailPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 1: Providers */}
      <Route
        path="/providers"
        element={
          <ProtectedDashboard>
            <ProviderListPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/providers/new"
        element={
          <ProtectedDashboard>
            <ProviderRegisterPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/providers/:id"
        element={
          <ProtectedDashboard>
            <ProviderDetailPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/admin/providers"
        element={
          <ProtectedDashboard>
            <ProviderVerificationPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/admin/providers/:id"
        element={
          <ProtectedDashboard>
            <ProviderVerificationPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/admin/superadmin"
        element={
          <ProtectedDashboard>
            <SuperadminDashboardPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/admin/users"
        element={
          <ProtectedDashboard>
            <AdminUsersPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/admin/categories"
        element={
          <ProtectedDashboard>
            <AdminCategoriesPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/admin/applications"
        element={
          <ProtectedDashboard>
            <AdminUserApplicationsPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 2: Catalog */}
      <Route
        path="/dashboard/services"
        element={
          <ProtectedDashboard>
            <ProviderServicesPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/services/new"
        element={
          <ProtectedDashboard>
            <PublishServicePage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/services/:id/edit"
        element={
          <ProtectedDashboard>
            <EditServicePage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 3: Orders */}
      <Route
        path="/dashboard/cart"
        element={
          <ProtectedDashboard>
            <CartPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/quotations/client"
        element={
          <ProtectedDashboard>
            <ClientQuotationsPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/quotations/provider"
        element={
          <ProtectedDashboard>
            <ProviderQuotationsPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/quotations/:id"
        element={
          <ProtectedDashboard>
            <OrderDetailPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/orders"
        element={
          <ProtectedDashboard>
            <OrdersOrClientServices />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 4: Operations + Expediente Maestro */}
      <Route
        path="/dashboard/operations"
        element={
          <ProtectedDashboard>
            <OperationsListPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/operations/cases/:id"
        element={
          <ProtectedDashboard>
            <CaseDetailPage />
          </ProtectedDashboard>
        }
      />
        <Route
          path="/dashboard/operations/:id"
          element={
            <ProtectedDashboard>
              <OperationDetailPage />
            </ProtectedDashboard>
          }
        />

        {/* Discrepancies (SIDUNEA-AGD Matrix) */}
        <Route
          path="/dashboard/discrepancies"
          element={
            <ProtectedDashboard>
              <DiscrepancyMatrixListPage />
            </ProtectedDashboard>
          }
        />
        <Route
          path="/dashboard/discrepancies/:id"
          element={
            <ProtectedDashboard>
              <DiscrepancyMatrixDetailPage />
            </ProtectedDashboard>
          }
        />

      {/* Protected — Phase 5: TOS */}
      <Route
        path="/dashboard/container-yard"
        element={
          <ProtectedDashboard>
            <ContainerYardPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/tos/transport"
        element={
          <ProtectedDashboard>
            <TransportRegistryPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/tos/appointments"
        element={
          <ProtectedDashboard>
            <AppointmentsPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/tos/appointments/new"
        element={
          <ProtectedDashboard>
            <BookAppointmentPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/tos/gate-control"
        element={
          <ProtectedDashboard>
            <GateControlScannerPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/tos/tracking"
        element={
          <ProtectedDashboard>
            <TransportTrackingPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 6: WMS */}
      <Route
        path="/dashboard/wms/locations"
        element={
          <ProtectedDashboard>
            <LocationsMapPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/wms/weighing"
        element={
          <ProtectedDashboard>
            <WeighingStationPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/wms/inventory"
        element={
          <ProtectedDashboard>
            <InventoryDashboardPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 7: Shipping */}
      <Route
        path="/dashboard/shipping/vessels"
        element={
          <ProtectedDashboard>
            <VesselManagerPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/shipping/voyages"
        element={
          <ProtectedDashboard>
            <VoyageManagerPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 7: SIDUNEA */}
      <Route
        path="/dashboard/sidunea/mirror"
        element={
          <ProtectedDashboard>
            <SiduneaMirrorPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 8: Risk Engine */}
      <Route
        path="/dashboard/risk/alerts"
        element={
          <ProtectedDashboard>
            <RiskDashboardPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 9: Billing */}
      <Route
        path="/dashboard/billing"
        element={
          <ProtectedDashboard>
            <FinanceDashboardPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/billing/payments"
        element={
          <ProtectedDashboard>
            <PaymentManagerPage />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/dashboard/billing/settlements"
        element={
          <ProtectedDashboard>
            <SettlementsPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — Phase 10: Analytics */}
      <Route
        path="/dashboard/analytics"
        element={
          <ProtectedDashboard>
            <AnalyticsDashboardPage />
          </ProtectedDashboard>
        }
      />

      {/* Protected — TOS Slot Admin */}
      <Route
        path="/dashboard/tos/slots"
        element={
          <ProtectedDashboard>
            <SlotAdminPage />
          </ProtectedDashboard>
        }
      />

      {/* Home & fallback */}
      <Route path="/"   element={<PublicMarketplacePage />} />
      <Route path="*"   element={<Navigate to="/" replace />} />
    </Routes>
  );
}
