import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/lib/auth/auth.store';
import { useMemo } from 'react';
import { useServices } from '@/features/catalog/catalog.hooks';
import { useProviderQuotations } from '@/features/orders/orders.hooks';
import { useInvoices } from '@/features/billing/billing.hooks';
import type { Quotation, QuotationState } from '@/features/orders/orders.api';
import { useDrivers, useMyAppointments, useTransportOrders, useVehicles } from '@/features/tos/tos.hooks';

// Dashboard enriquecido (datos reales + diseño moderno) en su propio archivo.
export { CustomsAgentDashboard } from './CustomsAgentDashboard';

// ─── Shared primitives ────────────────────────────────────────────────────────

function KpiCard({ label, value, to, alert }: { label: string; value: string | number; to?: string; alert?: boolean }) {
  const navigate = useNavigate();
  return (
    <div
      className={`dp-kpi-card ${alert ? 'dp-kpi-card--error' : ''}`}
      style={{ cursor: to ? 'pointer' : 'default' }}
      onClick={() => to && navigate(to)}
    >
      <div className="dp-kpi-label">{label}</div>
      <div className={`dp-kpi-value ${alert ? 'dp-kpi-value--error' : ''}`}>{value}</div>
    </div>
  );
}

function QuickLink({ label, to, description }: { label: string; to: string; description?: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(to)} className="dp-card" style={{ textAlign: 'left', border: '1px solid var(--dp-border)', gap: 4, padding: '16px 20px' }}>
      <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--dp-navy)' }}>{label}</span>
      {description && <span style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{description}</span>}
    </button>
  );
}

function DashboardShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">{subtitle}</span>
          <h1 className="dp-title">{title}</h1>
          <p className="dp-sub">{user?.login}</p>
          <div className="dp-divider" />
        </div>
      </div>
      {children}
    </div>
  );
}

function fmtMoney(value: number, currency = 'USD') {
  return value.toLocaleString('es-VE', { style: 'currency', currency, maximumFractionDigits: 0 });
}

function friendlyName(login?: string | null, fallback = 'Usuario') {
  if (!login) return fallback;
  const local = login.split('@')[0].replace(/[._-]+/g, ' ').trim();
  return local.replace(/\b\w/g, (c) => c.toUpperCase());
}

const QUOTE_BADGE: Record<QuotationState, { label: string; cls: string }> = {
  draft:     { label: 'Borrador',      cls: 'dp-badge--neutral' },
  requested: { label: 'Por cotizar',   cls: 'dp-badge--warning' },
  sent:      { label: 'Enviada',       cls: 'dp-badge--info' },
  accepted:  { label: 'Aceptada',      cls: 'dp-badge--success' },
  rejected:  { label: 'Rechazada',     cls: 'dp-badge--error' },
  expired:   { label: 'Expirada',      cls: 'dp-badge--neutral' },
  cancelled: { label: 'Cancelada',     cls: 'dp-badge--neutral' },
};

function KpiTile({
  label, value, sub, icon, accent = 'navy', to, loading,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: string;
  accent?: 'navy' | 'orange' | 'success' | 'warning';
  to?: string;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  const valueCls = accent === 'navy' ? '' : `dp-kpi-value--${accent}`;
  return (
    <button
      type="button"
      className={`dp-kpi-card dp-kpi-card--${accent} ${to ? 'dp-kpi-card--link' : ''}`}
      onClick={() => to && navigate(to)}
      style={{ font: 'inherit', textAlign: 'left', width: '100%' }}
    >
      <div className="dp-kpi-top">
        <span className="dp-kpi-label">{label}</span>
        <span className={`dp-icon-circle dp-icon-circle--${accent}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </span>
      </div>
      <div className={`dp-kpi-value ${valueCls}`}>{loading ? '··' : value}</div>
      {sub && <p className="dp-kpi-sub">{sub}</p>}
    </button>
  );
}

function QuickItem({ icon, title, desc, to }: { icon: string; title: string; desc: string; to: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" className="dp-quick-item" onClick={() => navigate(to)}>
      <span className="dp-icon-circle dp-icon-circle--navy">
        <span className="material-symbols-outlined">{icon}</span>
      </span>
      <span className="dp-quick-item__body">
        <span className="dp-quick-item__title">{title}</span>
        <span className="dp-quick-item__desc">{desc}</span>
      </span>
      <span className="material-symbols-outlined dp-quick-item__chev">chevron_right</span>
    </button>
  );
}

// ─── Role Dashboards ─────────────────────────────────────────────────────────

export function WarehouseDashboard() {
  return (
    <DashboardShell title="Panel — AGD / Almacén" subtitle="Recepción, inventario y despacho WMS">
      <div className="dp-kpi-grid">
        <KpiCard label="Inventario"      value="Ver" to="/dashboard/wms/inventory" />
        <KpiCard label="Slots Activos"   value="Ver" to="/dashboard/tos/slots" />
        <KpiCard label="Pesajes"         value="Ver" to="/dashboard/wms/weighing" />
        <KpiCard label="Discrepancias"   value="Ver" to="/dashboard/discrepancies" />
      </div>
      <p className="dp-overline" style={{ marginBottom: 12 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <QuickLink label="Inventario WMS"  to="/dashboard/wms/inventory" description="Stock, despacho y movimientos" />
        <QuickLink label="Gestión de Slots" to="/dashboard/tos/slots"    description="Crear y administrar cupos TOS" />
        <QuickLink label="Pesaje / Romana" to="/dashboard/wms/weighing"  description="Registro de pesajes" />
        <QuickLink label="Ubicaciones"     to="/dashboard/wms/locations" description="Mapa de patio y almacén" />
        <QuickLink label="Conciliación"    to="/dashboard/discrepancies" description="Diferencias WMS vs SIDUNEA" />
      </div>
    </DashboardShell>
  );
}

export function ContainerYardDashboard() {
  return (
    <DashboardShell title="Panel — Patio de Contenedores" subtitle="Recepción, acomodo y despacho de patio">
      <div className="dp-kpi-grid">
        <KpiCard label="Patio" value="Abrir" to="/dashboard/container-yard" />
        <KpiCard label="Gate control" value="Abrir" to="/dashboard/tos/gate-control" />
        <KpiCard label="Ubicaciones" value="Abrir" to="/dashboard/wms/locations" />
        <KpiCard label="Citas" value="Abrir" to="/dashboard/tos/appointments" />
      </div>
      <p className="dp-overline" style={{ marginBottom: 12 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <QuickLink label="Patio de contenedores" to="/dashboard/container-yard" description="Recibir, acomodar y despachar contenedores" />
        <QuickLink label="Gate Control" to="/dashboard/tos/gate-control" description="Entrada y salida por QR/manual" />
        <QuickLink label="Mapa de patio" to="/dashboard/wms/locations" description="Bloques, posiciones y ocupación" />
        <QuickLink label="Agenda TOS" to="/dashboard/tos/appointments" description="Citas de recepción/despacho" />
      </div>
    </DashboardShell>
  );
}

export function TransportDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const providerId = String(user?.partner_id || '');

  const { data: servicesData, isLoading: loadingServices } = useServices({ providerId, publishedOnly: false });
  const { data: quotations = [], isLoading: loadingQuotes } = useProviderQuotations();
  const { data: transportOrders = [], isLoading: loadingOrders } = useTransportOrders();
  const { data: vehicles = [], isLoading: loadingVehicles } = useVehicles();
  const { data: drivers = [] } = useDrivers();
  const { data: appointments = [] } = useMyAppointments();
  const { data: invoicesData, isLoading: loadingInvoices } = useInvoices(50, 0);

  const services = servicesData?.data ?? [];
  const carrierServices = services.filter((service) => service.provider?.providerType === 'carrier' || service.serviceScope?.providerType === 'carrier');
  const visibleServices = carrierServices.length > 0 ? carrierServices : services;
  const publishedCount = visibleServices.filter((service) => service.published).length;
  const draftCount = visibleServices.length - publishedCount;

  const pendingQuotes = quotations.filter((quotation) => quotation.state === 'requested').length;
  const acceptedQuotes = quotations.filter((quotation) => quotation.state === 'accepted').length;
  const activeTransportOrders = transportOrders.filter((order) => !['completed', 'cancelled', 'rejected'].includes(String(order.status || '').toLowerCase())).length;
  const scheduledAppointments = appointments.filter((appointment) => ['scheduled', 'confirmed', 'arrived'].includes(String(appointment.status || '').toLowerCase())).length;
  const availableVehicles = vehicles.filter((vehicle) => vehicle.status === 'available').length;

  const invoices = invoicesData?.invoices ?? [];
  const currency = invoices[0]?.currency ?? 'USD';
  const totalInvoiced = invoices.reduce((sum, invoice) => sum + Number(invoice.amountTotal || 0), 0);
  const totalResidual = invoices.reduce((sum, invoice) => sum + Number(invoice.amountResidual || 0), 0);
  const collected = Math.max(totalInvoiced - totalResidual, 0);
  const collectedPct = totalInvoiced > 0 ? Math.round((collected / totalInvoiced) * 100) : 0;

  const recentQuotes = useMemo(
    () => [...quotations]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5),
    [quotations],
  );

  const executionSteps = [
    { title: 'Servicio publicado', desc: 'Tarifa, cobertura, documentos y política de pago configurados.', done: publishedCount > 0 },
    { title: 'Cotización recibida', desc: 'Cliente solicita transporte desde el marketplace.', done: quotations.length > 0 },
    { title: 'Documentos validados', desc: 'Transportista aprueba o rechaza soportes con motivo.', done: acceptedQuotes > 0 },
    { title: 'Orden en ejecución', desc: 'Asignación de unidad, citas, tracking y evidencias.', done: activeTransportOrders > 0 },
  ];

  const today = new Date().toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="dp-page">
      <div className="dp-hero">
        <div className="dp-hero__content">
          <span className="dp-hero__eyebrow">
            <span className="material-symbols-outlined">local_shipping</span>
            Transportista marketplace
          </span>
          <h1 className="dp-hero__title">Hola, {friendlyName(user?.login, 'Transportista')}</h1>
          <p className="dp-hero__sub">
            Publica servicios de transporte, responde cotizaciones, coordina unidades y controla pagos desde un solo tablero.
          </p>
        </div>
        <div className="dp-hero__actions">
          <span className="dp-hero__date">
            <span className="material-symbols-outlined">calendar_today</span>
            {today}
          </span>
          <button type="button" className="dp-btn dp-btn--orange dp-btn--lg" onClick={() => navigate('/dashboard/services/new')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add_circle</span>
            Publicar transporte
          </button>
        </div>
      </div>

      <div className="dp-kpi-grid">
        <KpiTile
          label="Servicios publicados"
          value={publishedCount}
          sub={`${visibleServices.length} configurados · ${draftCount} borrador${draftCount === 1 ? '' : 'es'}`}
          icon="category"
          accent="navy"
          to="/dashboard/services"
          loading={loadingServices}
        />
        <KpiTile
          label="Cotizaciones por responder"
          value={pendingQuotes}
          sub={`${quotations.length} solicitudes recibidas`}
          icon="request_quote"
          accent="orange"
          to="/dashboard/quotations/provider"
          loading={loadingQuotes}
        />
        <KpiTile
          label="Órdenes en ejecución"
          value={activeTransportOrders}
          sub="Asignación, tracking y evidencias"
          icon="route"
          accent="success"
          to="/dashboard/tos/tracking"
          loading={loadingOrders}
        />
        <KpiTile
          label="Flota disponible"
          value={availableVehicles}
          sub={`${vehicles.length} vehículo${vehicles.length === 1 ? '' : 's'} · ${drivers.length} chofer${drivers.length === 1 ? '' : 'es'}`}
          icon="local_shipping"
          accent="navy"
          to="/dashboard/tos/transport"
          loading={loadingVehicles}
        />
        <KpiTile
          label="Citas programadas"
          value={scheduledAppointments}
          sub={`${appointments.length} cita${appointments.length === 1 ? '' : 's'} en historial`}
          icon="event"
          accent="success"
          to="/dashboard/tos/appointments"
        />
        <KpiTile
          label="Por cobrar"
          value={fmtMoney(totalResidual, currency)}
          sub="Pagos pendientes por confirmar"
          icon="payments"
          accent="warning"
          to="/dashboard/billing"
          loading={loadingInvoices}
        />
      </div>

      <div className="dp-layout-2">
        <div className="dp-stack">
          <div className="dp-card">
            <div className="dp-card-header">
              <h3 className="dp-card-title">
                <span className="material-symbols-outlined">schema</span>
                Flujo operativo del transporte
              </h3>
              <button type="button" className="dp-btn dp-btn--link" onClick={() => navigate('/dashboard/orders')}>
                Ver órdenes
              </button>
            </div>
            <div className="dp-timeline">
              {executionSteps.map((step, index) => (
                <div key={step.title} className="dp-tl-item">
                  <div className={`dp-tl-dot ${step.done ? 'dp-tl-dot--success' : 'dp-tl-dot--neutral'}`} />
                  <div className="dp-tl-body">
                    <div className="dp-tl-date">Paso {index + 1}</div>
                    <div className="dp-tl-text" style={{ fontWeight: 800, color: 'var(--dp-navy)' }}>{step.title}</div>
                    <div className="dp-kpi-sub" style={{ marginTop: 2 }}>{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="dp-card">
            <div className="dp-card-header">
              <h3 className="dp-card-title">
                <span className="material-symbols-outlined">request_quote</span>
                Cotizaciones recientes
              </h3>
              <button type="button" className="dp-btn dp-btn--link" onClick={() => navigate('/dashboard/quotations/provider')}>
                Ver todas
              </button>
            </div>

            {loadingQuotes ? (
              <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando cotizaciones…</p></div>
            ) : recentQuotes.length === 0 ? (
              <div className="dp-empty" style={{ padding: '32px 24px' }}>
                <span className="material-symbols-outlined">inbox</span>
                <h3>Sin solicitudes de transporte</h3>
                <p>Cuando un cliente cotice un servicio de transporte, aparecerá aquí.</p>
              </div>
            ) : (
              <div>
                {recentQuotes.map((quotation: Quotation) => {
                  const badge = QUOTE_BADGE[quotation.state] ?? QUOTE_BADGE.draft;
                  return (
                    <div key={quotation.id} className="dp-list-row" onClick={() => navigate(`/dashboard/quotations/${quotation.id}`)}>
                      <span className="dp-icon-circle dp-icon-circle--navy">
                        <span className="material-symbols-outlined">local_shipping</span>
                      </span>
                      <div className="dp-list-row__body">
                        <div className="dp-list-row__title">{quotation.quotationNumber}</div>
                        <div className="dp-list-row__meta">
                          <span>{quotation.clientName || `Cliente #${quotation.clientPartnerId}`}</span>
                          <span>·</span>
                          <span>{new Date(quotation.createdAt).toLocaleDateString('es-VE')}</span>
                          <span className={`dp-badge ${badge.cls}`}>{badge.label}</span>
                        </div>
                      </div>
                      <div className="dp-list-row__amount">
                        {Number(quotation.amountTotal) > 0 ? fmtMoney(Number(quotation.amountTotal), quotation.currencyCode) : 'Cotizar'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="dp-stack">
          <div className="dp-card">
            <div className="dp-card-header">
              <h3 className="dp-card-title">
                <span className="material-symbols-outlined">payments</span>
                Pagos y liquidación
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--dp-muted)' }}>Cobrado</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--dp-success)' }}>{collectedPct}%</span>
            </div>
            <div className="dp-progress-track" style={{ marginBottom: 14 }}>
              <div className="dp-progress-fill dp-progress-fill--success" style={{ width: `${collectedPct}%` }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <div className="dp-kpi-label" style={{ marginBottom: 4 }}>Cobrado</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--dp-navy)' }}>{fmtMoney(collected, currency)}</div>
              </div>
              <div>
                <div className="dp-kpi-label" style={{ marginBottom: 4 }}>Por cobrar</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--dp-warning)' }}>{fmtMoney(totalResidual, currency)}</div>
              </div>
            </div>
            <button type="button" className="dp-btn dp-btn--ghost dp-btn--sm" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }} onClick={() => navigate('/dashboard/billing')}>
              Revisar pagos
            </button>
          </div>

          <div className="dp-card">
            <div className="dp-card-header">
              <h3 className="dp-card-title">
                <span className="material-symbols-outlined">bolt</span>
                Accesos del transportista
              </h3>
            </div>
            <div className="dp-quick-list">
              <QuickItem icon="add_business" title="Publicar transporte" desc="Tarifa, SLA, documentos y estados" to="/dashboard/services/new" />
              <QuickItem icon="category" title="Mis servicios" desc="Publicados y borradores" to="/dashboard/services" />
              <QuickItem icon="request_quote" title="Cotizaciones" desc="Responder solicitudes de clientes" to="/dashboard/quotations/provider" />
              <QuickItem icon="local_shipping" title="Flota y conductores" desc="Unidades disponibles y registros TOS" to="/dashboard/tos/transport" />
              <QuickItem icon="event" title="Citas de carga" desc="Agenda de retiro y despacho" to="/dashboard/tos/appointments" />
              <QuickItem icon="gps_fixed" title="Tracking" desc="Seguimiento de viajes activos" to="/dashboard/tos/tracking" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PortDashboard() {
  return (
    <DashboardShell title="Panel — Operador Portuario" subtitle="Control de terminal, buques y contenedores">
      <div className="dp-kpi-grid">
        <KpiCard label="Buques en Puerto"       value="—" to="/dashboard/operations" />
        <KpiCard label="Contenedores en Patio"  value="—" to="/dashboard/wms/inventory" />
        <KpiCard label="Turnos Activos"         value="—" />
        <KpiCard label="Citas Pendientes"       value="—" to="/dashboard/tos/appointments" />
      </div>
      <p className="dp-overline" style={{ marginBottom: 12 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <QuickLink label="Operaciones"   to="/dashboard/operations"      description="Expedientes portuarios activos" />
        <QuickLink label="Rastreo TOS"   to="/dashboard/tos/tracking"    description="Posición de unidades en tiempo real" />
        <QuickLink label="Citas TOS"     to="/dashboard/tos/appointments" description="Agenda de operaciones" />
        <QuickLink label="Gate Control"  to="/dashboard/tos/gate-control" description="Scanner de acceso" />
        <QuickLink label="Inventario"    to="/dashboard/wms/inventory"   description="Contenedores en patio" />
      </div>
    </DashboardShell>
  );
}

export function ProviderDashboard() {
  const navigate = useNavigate();
  return (
    <DashboardShell title="Panel — Proveedor" subtitle="Servicios publicados, cotizaciones y órdenes">
      <div className="dp-kpi-grid">
        <KpiCard label="Servicios Activos"        value="—" to="/dashboard/services" />
        <KpiCard label="Cotizaciones Pendientes"  value="—" to="/dashboard/quotations/provider" />
        <KpiCard label="Órdenes en Curso"         value="—" to="/dashboard/orders" />
        <KpiCard label="Valoración Promedio"      value="—" />
      </div>
      <p className="dp-overline" style={{ marginBottom: 12 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <QuickLink label="Mis servicios"  to="/dashboard/services"              description="Publicar y gestionar servicios" />
        <QuickLink label="Cotizaciones"   to="/dashboard/quotations/provider"   description="Responder solicitudes" />
        <QuickLink label="Órdenes"        to="/dashboard/orders"                description="Seguimiento de pedidos" />
        <QuickLink label="Mi empresa"     to="/providers"                       description="Perfil de proveedor" />
      </div>
      <button type="button" className="dp-btn dp-btn--orange" onClick={() => navigate('/marketplace')}>
        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>storefront</span>
        Ver mi presencia en el marketplace
      </button>
    </DashboardShell>
  );
}

export function RiskAuditorDashboard() {
  return (
    <DashboardShell title="Panel — Auditor / Riesgo" subtitle="Control de riesgo, cumplimiento y auditoría">
      <div className="dp-kpi-grid">
        <KpiCard label="Alertas Activas" value="Ver" to="/dashboard/risk/alerts" alert />
        <KpiCard label="Operaciones"     value="Ver" to="/dashboard/operations" />
        <KpiCard label="SIDUNEA"         value="Ver" to="/dashboard/sidunea/mirror" />
        <KpiCard label="Analytics"       value="Ver" to="/dashboard/analytics" />
      </div>
      <p className="dp-overline" style={{ marginBottom: 12 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <QuickLink label="Riesgo y alertas" to="/dashboard/risk/alerts"    description="Evaluar operaciones y levantar alertas" />
        <QuickLink label="SIDUNEA Mirror"   to="/dashboard/sidunea/mirror" description="Referencias aduaneras registradas" />
        <QuickLink label="Operaciones"      to="/dashboard/operations"     description="Expedientes bajo revisión" />
        <QuickLink label="Analytics"        to="/dashboard/analytics"      description="Métricas globales en tiempo real" />
      </div>
    </DashboardShell>
  );
}

export function FinanceDashboard() {
  return (
    <DashboardShell title="Panel — Finanzas" subtitle="Facturación, cobros y comisiones">
      <div className="dp-kpi-grid">
        <KpiCard label="Facturas Emitidas"  value="Ver" to="/dashboard/billing" />
        <KpiCard label="Liquidaciones"      value="Ver" to="/dashboard/billing/settlements" />
        <KpiCard label="Control de Pagos"   value="Ver" to="/dashboard/billing/payments" />
        <KpiCard label="Órdenes Activas"    value="—"   to="/dashboard/orders" />
      </div>
      <p className="dp-overline" style={{ marginBottom: 12 }}>Accesos rápidos</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <QuickLink label="Facturación"      to="/dashboard/billing"               description="Facturas, saldos y comisiones" />
        <QuickLink label="Liquidaciones"    to="/dashboard/billing/settlements"   description="Estado de liquidaciones a proveedores" />
        <QuickLink label="Control de Pagos" to="/dashboard/billing/payments"      description="Gestionar y conciliar pagos" />
        <QuickLink label="Órdenes"          to="/dashboard/orders"                description="Órdenes de clientes" />
        <QuickLink label="Cotizaciones"     to="/dashboard/quotations/provider"   description="Cotizaciones pendientes" />
      </div>
    </DashboardShell>
  );
}
