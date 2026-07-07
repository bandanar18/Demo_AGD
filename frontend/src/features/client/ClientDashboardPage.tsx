import { useNavigate } from 'react-router-dom';
import { useClientOrders, useClientQuotations } from '@/features/orders/orders.hooks';
import { useAuthStore } from '@/lib/auth/auth.store';
import type { Quotation, LogisticsOrder } from '@/features/orders/orders.api';

const OP_LABELS: Record<string, string> = {
  import:         'Importación',
  export:         'Exportación',
  transit:        'Tránsito',
  reexport:       'Re-exportación',
  bonded_storage: 'Depósito aduanero',
};

const Q_STATE_LABEL: Record<string, string> = {
  draft:     'Borrador',
  requested: 'En revisión',
  sent:      'Lista para aceptar',
  accepted:  'Aceptada',
  rejected:  'Rechazada',
  expired:   'Expirada',
  cancelled: 'Cancelada',
};
const Q_STATE_CLS: Record<string, string> = {
  draft:     'dp-badge--neutral',
  requested: 'dp-badge--warning',
  sent:      'dp-badge--info',
  accepted:  'dp-badge--success',
  rejected:  'dp-badge--error',
  expired:   'dp-badge--neutral',
  cancelled: 'dp-badge--neutral',
};

const O_STATE_LABEL: Record<string, string> = {
  confirmed:   'Confirmado',
  in_progress: 'En curso',
  observed:    'Con observaciones',
  completed:   'Finalizado',
  cancelled:   'Cancelado',
  draft:       'Borrador',
};
const O_STATE_CLS: Record<string, string> = {
  confirmed:   'dp-badge--info',
  in_progress: 'dp-badge--warning',
  observed:    'dp-badge--error',
  completed:   'dp-badge--success',
  cancelled:   'dp-badge--neutral',
  draft:       'dp-badge--neutral',
};

export function ClientDashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: quotations, isLoading: isLoadingQ } = useClientQuotations();
  const { data: orders,     isLoading: isLoadingO } = useClientOrders();

  // Derived state
  const activeQuotations  = (quotations ?? []).filter((q) => ['requested', 'sent'].includes(q.state));
  const pendingAcceptance = (quotations ?? []).filter((q) => q.state === 'sent');
  const recentQuotations  = (quotations ?? []).slice(0, 6);
  const activeOrders      = (orders ?? []).filter((o: LogisticsOrder) =>
    ['confirmed', 'in_progress', 'observed'].includes(o.state),
  );

  const firstName = user?.login ? user.login.split('@')[0] : null;

  return (
    <div className="dp-page">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Portal Cliente · Importador / Exportador</span>
          <h1 className="dp-title">
            {firstName ? `Hola, ${firstName}` : 'Mi operativa logística'}
          </h1>
          <p className="dp-sub">
            Sigue el estado de tus cotizaciones y servicios en tiempo real.
          </p>
          <div className="dp-divider" />
        </div>
        <button
          className="dp-btn dp-btn--orange dp-btn--lg"
          type="button"
          onClick={() => navigate('/marketplace')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>search</span>
          Buscar servicios
        </button>
      </div>

      {/* ── Pending actions banner ───────────────────────────────────────────── */}
      {pendingAcceptance.length > 0 && (
        <div className="dp-alert dp-alert--info" style={{ marginBottom: 24, alignItems: 'center' }}>
          <span className="material-symbols-outlined">notifications_active</span>
          <div style={{ flex: 1 }}>
            <strong>
              {pendingAcceptance.length === 1
                ? '1 cotización espera tu aceptación'
                : `${pendingAcceptance.length} cotizaciones esperan tu aceptación`}
            </strong>
            <p style={{ margin: '3px 0 0', fontSize: 12 }}>
              Revisa los precios propuestos y confirma para iniciar el servicio.
            </p>
          </div>
          <button
            className="dp-btn dp-btn--primary dp-btn--sm"
            type="button"
            onClick={() => navigate('/dashboard/quotations/client')}
            style={{ flexShrink: 0 }}
          >
            Ver cotizaciones →
          </button>
        </div>
      )}

      {/* ── KPIs ────────────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div
          className="dp-kpi-card dp-kpi-card--link"
          onClick={() => navigate('/dashboard/quotations/client')}
        >
          <div className="dp-kpi-label">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>
              request_quote
            </span>
            Cotizaciones activas
          </div>
          <div className="dp-kpi-value">{isLoadingQ ? '—' : activeQuotations.length}</div>
          <div className="dp-kpi-sub">
            {pendingAcceptance.length > 0
              ? `${pendingAcceptance.length} lista${pendingAcceptance.length > 1 ? 's' : ''} para aceptar`
              : 'Sin pendientes'}
          </div>
        </div>

        <div
          className="dp-kpi-card dp-kpi-card--link"
          onClick={() => navigate('/dashboard/orders')}
        >
          <div className="dp-kpi-label">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>
              work_history
            </span>
            Servicios en curso
          </div>
          <div className="dp-kpi-value">{isLoadingO ? '—' : activeOrders.length}</div>
          <div className="dp-kpi-sub">
            {activeOrders.length > 0 ? 'En ejecución activa' : 'Sin servicios activos'}
          </div>
        </div>
      </div>

      {/* ── Main grid ───────────────────────────────────────────────────────── */}
      <div className="dp-layout-equal">

        {/* Cotizaciones recientes */}
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">request_quote</span>
              Cotizaciones recientes
            </h2>
            <button
              className="dp-btn dp-btn--link dp-btn--sm"
              type="button"
              onClick={() => navigate('/dashboard/quotations/client')}
            >
              Ver todas
            </button>
          </div>

          {isLoadingQ ? (
            <div className="dp-loading" style={{ padding: '24px 0' }}>
              <div className="dp-loading-spinner" style={{ width: 18, height: 18 }} />
              <span style={{ fontSize: 13 }}>Cargando…</span>
            </div>
          ) : recentQuotations.length === 0 ? (
            <div className="dp-empty" style={{ padding: '28px 0' }}>
              <span className="material-symbols-outlined">request_quote</span>
              <h3>Sin cotizaciones aún</h3>
              <p>Solicita un servicio desde el marketplace.</p>
              <button
                className="dp-btn dp-btn--orange"
                type="button"
                onClick={() => navigate('/marketplace')}
              >
                Buscar servicios
              </button>
            </div>
          ) : (
            <div>
              {recentQuotations.map((q: Quotation) => {
                const isSent = q.state === 'sent';
                return (
                  <div
                    key={q.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '11px 0', borderBottom: '1px solid var(--dp-border-low)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--dp-navy)',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                      }}>
                        {q.quotationNumber}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 2 }}>
                        {OP_LABELS[q.operationType] ?? q.operationType}
                        {' · '}
                        {new Date(q.createdAt).toLocaleDateString('es-VE')}
                      </div>
                    </div>

                    <span className={`dp-badge ${Q_STATE_CLS[q.state] ?? 'dp-badge--neutral'}`}
                      style={{ flexShrink: 0 }}>
                      {Q_STATE_LABEL[q.state] ?? q.state}
                    </span>

                    <button
                      className={isSent ? 'dp-btn dp-btn--orange dp-btn--sm' : 'dp-btn dp-btn--ghost dp-btn--sm'}
                      type="button"
                      style={{ flexShrink: 0 }}
                      onClick={() => navigate(`/dashboard/quotations/${q.id}`)}
                    >
                      {isSent ? 'Aceptar' : 'Ver →'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Servicios en curso */}
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">work_history</span>
              Servicios en curso
            </h2>
            <button
              className="dp-btn dp-btn--link dp-btn--sm"
              type="button"
              onClick={() => navigate('/dashboard/orders')}
            >
              Ver todos
            </button>
          </div>

          {isLoadingO ? (
            <div className="dp-loading" style={{ padding: '24px 0' }}>
              <div className="dp-loading-spinner" style={{ width: 18, height: 18 }} />
              <span style={{ fontSize: 13 }}>Cargando…</span>
            </div>
          ) : activeOrders.length === 0 ? (
            <div className="dp-empty" style={{ padding: '28px 0' }}>
              <span className="material-symbols-outlined">work_history</span>
              <h3>Sin servicios activos</h3>
              <p>Acepta una cotización para iniciar un servicio logístico.</p>
            </div>
          ) : (
            <div>
              {activeOrders.slice(0, 6).map((order: LogisticsOrder) => (
                <div
                  key={order.id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '11px 0', borderBottom: '1px solid var(--dp-border-low)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--dp-navy)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      {order.orderNumber}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 2 }}>
                      {OP_LABELS[order.operationType] ?? 'Servicio'}
                      {' · '}
                      {new Date(order.createdAt).toLocaleDateString('es-VE')}
                    </div>
                  </div>

                  <span className={`dp-badge ${O_STATE_CLS[order.state] ?? 'dp-badge--neutral'}`}
                    style={{ flexShrink: 0 }}>
                    {O_STATE_LABEL[order.state] ?? order.state}
                  </span>

                  <button
                    className="dp-btn dp-btn--ghost dp-btn--sm"
                    type="button"
                    style={{ flexShrink: 0 }}
                    onClick={() => navigate('/dashboard/orders')}
                  >
                    Ver →
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Tip if no active orders but has quotations */}
          {!isLoadingO && activeOrders.length === 0 && activeQuotations.length > 0 && (
            <div style={{
              marginTop: 12, padding: '10px 14px', background: 'var(--dp-surface)',
              border: '1px solid var(--dp-border-low)', borderRadius: 8, fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.5,
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4, color: 'var(--dp-orange)' }}>
                lightbulb
              </span>
              Tienes {activeQuotations.length} cotización{activeQuotations.length > 1 ? 'es' : ''} activa{activeQuotations.length > 1 ? 's' : ''}. Acepta una para que se convierta en servicio.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
