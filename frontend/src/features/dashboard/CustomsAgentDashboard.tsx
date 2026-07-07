import { useNavigate } from 'react-router-dom';
import { useMemo } from 'react';

import { useAuthStore } from '@/lib/auth/auth.store';
import { useServices } from '@/features/catalog/catalog.hooks';
import { useProviderQuotations } from '@/features/orders/orders.hooks';
import { useInvoices } from '@/features/billing/billing.hooks';
import type { Quotation, QuotationState } from '@/features/orders/orders.api';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMoney(value: number, currency = 'USD') {
  return value.toLocaleString('es-VE', { style: 'currency', currency, maximumFractionDigits: 0 });
}

function friendlyName(login?: string | null) {
  if (!login) return 'Agente';
  const local = login.split('@')[0].replace(/[._-]+/g, ' ').trim();
  return local.replace(/\b\w/g, (c) => c.toUpperCase());
}

const QUOTE_BADGE: Record<QuotationState, { label: string; cls: string }> = {
  draft:     { label: 'Borrador',      cls: 'dp-badge--neutral' },
  requested: { label: 'Por responder', cls: 'dp-badge--warning' },
  sent:      { label: 'Enviada',       cls: 'dp-badge--info' },
  accepted:  { label: 'Aceptada',      cls: 'dp-badge--success' },
  rejected:  { label: 'Rechazada',     cls: 'dp-badge--error' },
  expired:   { label: 'Expirada',      cls: 'dp-badge--neutral' },
  cancelled: { label: 'Cancelada',     cls: 'dp-badge--neutral' },
};

// ─── KPI tile ─────────────────────────────────────────────────────────────────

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

// ─── Dashboard ────────────────────────────────────────────────────────────────

export function CustomsAgentDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const providerId = String(user?.partner_id || '');

  const { data: servicesData, isLoading: loadingServices } = useServices({ providerId, publishedOnly: false });
  const { data: quotations = [], isLoading: loadingQuotes } = useProviderQuotations();
  const { data: invoicesData, isLoading: loadingInvoices } = useInvoices(50, 0);

  const services = servicesData?.data ?? [];
  const publishedCount = services.filter((s) => s.published).length;
  const draftCount = services.length - publishedCount;

  const pendingQuotes = quotations.filter((q) => q.state === 'requested').length;

  const invoices = invoicesData?.invoices ?? [];
  const currency = invoices[0]?.currency ?? 'USD';
  const totalInvoiced = invoices.reduce((s, i) => s + Number(i.amountTotal || 0), 0);
  const totalResidual = invoices.reduce((s, i) => s + Number(i.amountResidual || 0), 0);
  const collected = Math.max(totalInvoiced - totalResidual, 0);
  const unpaidCount = invoices.filter((i) => i.paymentState !== 'paid').length;
  const paidCount = invoices.filter((i) => i.paymentState === 'paid').length;
  const collectedPct = totalInvoiced > 0 ? Math.round((collected / totalInvoiced) * 100) : 0;

  const recentQuotes = useMemo(
    () => [...quotations]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5),
    [quotations],
  );

  const today = new Date().toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="dp-page">
      {/* ── Hero ── */}
      <div className="dp-hero">
        <div className="dp-hero__content">
          <span className="dp-hero__eyebrow">
            <span className="material-symbols-outlined">verified_user</span>
            Agente Aduanal
          </span>
          <h1 className="dp-hero__title">Hola, {friendlyName(user?.login)}</h1>
          <p className="dp-hero__sub">
            Gestiona tus servicios, responde cotizaciones y controla tu facturación
            desde un solo lugar.
          </p>
        </div>
        <div className="dp-hero__actions">
          <span className="dp-hero__date">
            <span className="material-symbols-outlined">calendar_today</span>
            {today}
          </span>
          <button type="button" className="dp-btn dp-btn--orange dp-btn--lg" onClick={() => navigate('/dashboard/services/new')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add_circle</span>
            Publicar servicio
          </button>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="dp-kpi-grid">
        <KpiTile
          label="Servicios publicados"
          value={publishedCount}
          sub={`${services.length} en total · ${draftCount} en borrador`}
          icon="category"
          accent="navy"
          to="/dashboard/services"
          loading={loadingServices}
        />
        <KpiTile
          label="Cotizaciones por responder"
          value={pendingQuotes}
          sub={`${quotations.length} recibidas en total`}
          icon="request_quote"
          accent="orange"
          to="/dashboard/quotations/provider"
          loading={loadingQuotes}
        />
        <KpiTile
          label="Por cobrar"
          value={fmtMoney(totalResidual, currency)}
          sub={`${unpaidCount} factura${unpaidCount === 1 ? '' : 's'} pendiente${unpaidCount === 1 ? '' : 's'}`}
          icon="account_balance_wallet"
          accent="warning"
          to="/dashboard/billing"
          loading={loadingInvoices}
        />
        <KpiTile
          label="Facturado"
          value={fmtMoney(totalInvoiced, currency)}
          sub={`${paidCount} factura${paidCount === 1 ? '' : 's'} pagada${paidCount === 1 ? '' : 's'}`}
          icon="receipt_long"
          accent="success"
          to="/dashboard/billing"
          loading={loadingInvoices}
        />
      </div>

      {/* ── Main grid ── */}
      <div className="dp-layout-2">
        {/* Recent quotations */}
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
              <h3>Aún no hay cotizaciones</h3>
              <p>Cuando un cliente solicite uno de tus servicios, aparecerá aquí para que respondas.</p>
            </div>
          ) : (
            <div>
              {recentQuotes.map((q: Quotation) => {
                const badge = QUOTE_BADGE[q.state] ?? QUOTE_BADGE.draft;
                const isImport = q.operationType === 'import';
                return (
                  <div
                    key={q.id}
                    className="dp-list-row"
                    onClick={() => navigate(`/dashboard/quotations/${q.id}`)}
                  >
                    <span className="dp-icon-circle dp-icon-circle--navy">
                      <span className="material-symbols-outlined">{isImport ? 'call_received' : 'call_made'}</span>
                    </span>
                    <div className="dp-list-row__body">
                      <div className="dp-list-row__title">{q.quotationNumber}</div>
                      <div className="dp-list-row__meta">
                        <span>{q.clientName || `Cliente #${q.clientPartnerId}`}</span>
                        <span>·</span>
                        <span>{isImport ? 'Importación' : 'Exportación'}</span>
                        <span>·</span>
                        <span>{new Date(q.createdAt).toLocaleDateString('es-VE')}</span>
                        <span className={`dp-badge ${badge.cls}`}>{badge.label}</span>
                      </div>
                    </div>
                    <div className="dp-list-row__amount">
                      {Number(q.amountTotal) > 0 ? fmtMoney(Number(q.amountTotal), q.currencyCode) : '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="dp-stack">
          {/* Billing summary */}
          <div className="dp-card">
            <div className="dp-card-header">
              <h3 className="dp-card-title">
                <span className="material-symbols-outlined">payments</span>
                Facturación
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--dp-muted)' }}>Cobrado</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--dp-success)' }}>{collectedPct}%</span>
            </div>
            <div className="dp-progress-track" style={{ marginBottom: 14 }}>
              <div
                className="dp-progress-fill dp-progress-fill--success"
                style={{ width: `${collectedPct}%` }}
              />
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
              Ver facturación completa
            </button>
          </div>

          {/* Quick actions */}
          <div className="dp-card">
            <div className="dp-card-header">
              <h3 className="dp-card-title">
                <span className="material-symbols-outlined">bolt</span>
                Accesos rápidos
              </h3>
            </div>
            <div className="dp-quick-list">
              <QuickItem icon="add_business" title="Publicar servicio"  desc="Crear un nuevo servicio"        to="/dashboard/services/new" />
              <QuickItem icon="category"     title="Mis servicios"      desc="Publicados y borradores"        to="/dashboard/services" />
              <QuickItem icon="request_quote" title="Cotizaciones"      desc="Responder solicitudes"          to="/dashboard/quotations/provider" />
              <QuickItem icon="person"       title="Mi perfil"          desc="Datos de tu cuenta"             to="/dashboard/profile" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
