import { useNavigate } from 'react-router-dom';
import { useDashboardMetrics } from '../analytics.hooks';

const TYPE_BADGE: Record<string, { label: string; cls: string }> = {
  document: { label: 'DOC', cls: 'dp-badge--navy' },
  wms:      { label: 'WMS', cls: 'dp-badge--info' },
  billing:  { label: 'FAC', cls: 'dp-badge--success' },
  risk:     { label: 'RSK', cls: 'dp-badge--error' },
  system:   { label: 'SYS', cls: 'dp-badge--neutral' },
  general:  { label: 'GEN', cls: 'dp-badge--warning' },
};

const STATUS_COLOR: Record<string, string> = {
  draft:      '#c5c5d3',
  pending:    '#d97706',
  in_transit: '#1d4ed8',
  in_customs: '#1e3a8a',
  completed:  '#12a05c',
  unknown:    '#6b7280',
};

const STATUS_LABEL: Record<string, string> = {
  draft:      'Borrador',
  pending:    'Pendiente',
  in_transit: 'En Tránsito',
  in_customs: 'En Aduana',
  completed:  'Completado',
  unknown:    'Desconocido',
};

const QUICK_LINKS = [
  { label: 'Operaciones',       desc: 'Expedientes y casos',       to: '/dashboard/operations',     topColor: '#1d4ed8' },
  { label: 'WMS — Inventario',  desc: 'Stock y movimientos',       to: '/dashboard/wms/inventory',  topColor: '#1e3a8a' },
  { label: 'Pesaje / Romana',   desc: 'Tickets de báscula',        to: '/dashboard/wms/weighing',   topColor: '#d97706' },
  { label: 'SIDUNEA Mirror',    desc: 'Referencias aduaneras',     to: '/dashboard/sidunea/mirror', topColor: '#00236f' },
  { label: 'Riesgo y Alertas',  desc: 'Motor de control',          to: '/dashboard/risk/alerts',    topColor: '#9d4300' },
  { label: 'Facturación',       desc: 'Facturas y comisiones',     to: '/dashboard/billing',        topColor: '#12a05c' },
];

export function AnalyticsDashboardPage() {
  const navigate                       = useNavigate();
  const { data, isLoading, error }     = useDashboardMetrics();

  if (isLoading) {
    return (
      <div className="dp-page">
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando métricas…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="dp-page">
        <div className="dp-empty">
          <span className="material-symbols-outlined">error_outline</span>
          <h3>Error al cargar métricas</h3>
          <p>No se pudo conectar con el servidor. Intente nuevamente.</p>
        </div>
      </div>
    );
  }

  const { kpis, activityTimeline, operationsDistribution } = data;
  const totalOps = Object.values(operationsDistribution).reduce((a, b) => a + b, 0) || 1;
  const distEntries = Object.entries(operationsDistribution).map(([status, count]) => ({
    status, count, pct: Math.round((count / totalOps) * 100),
  }));

  return (
    <div className="dp-page">
      {/* Header */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Control Tower</span>
          <h1 className="dp-title">Analytics del Marketplace</h1>
          <p className="dp-sub">Visión global de operaciones, inventario y finanzas en tiempo real.</p>
          <div className="dp-divider" />
        </div>
      </div>

      {/* KPIs */}
      <div className="dp-kpi-grid">
        <div
          className="dp-kpi-card dp-kpi-card--link"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/dashboard/operations')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/dashboard/operations'); } }}
          aria-label="Operaciones Activas: ver expedientes"
        >
          <div className="dp-kpi-label">Operaciones Activas</div>
          <div className="dp-kpi-value">{kpis.activeOperations}</div>
          <div className="dp-kpi-sub">Ver expedientes →</div>
        </div>

        <div
          className={`dp-kpi-card dp-kpi-card--link${kpis.pendingAlerts > 0 ? ' dp-kpi-card--error' : ' dp-kpi-card--success'}`}
          role="button"
          tabIndex={0}
          onClick={() => navigate('/dashboard/risk/alerts')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/dashboard/risk/alerts'); } }}
          aria-label={`Alertas Pendientes: ${kpis.pendingAlerts}`}
        >
          <div className="dp-kpi-label">Alertas Pendientes</div>
          <div className={`dp-kpi-value${kpis.pendingAlerts > 0 ? ' dp-kpi-value--error' : ' dp-kpi-value--success'}`}>
            {kpis.pendingAlerts}
          </div>
          <div className="dp-kpi-sub">{kpis.pendingAlerts > 0 ? 'Requieren atención' : 'Sin alertas'}</div>
        </div>

        <div
          className="dp-kpi-card dp-kpi-card--link dp-kpi-card--warning"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/dashboard/billing')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/dashboard/billing'); } }}
          aria-label="Deuda Total: ver facturación"
        >
          <div className="dp-kpi-label">Deuda Total</div>
          <div className="dp-kpi-value dp-kpi-value--warning">
            ${kpis.totalDebt.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className="dp-kpi-sub">{kpis.currency}</div>
        </div>

        <div
          className="dp-kpi-card dp-kpi-card--link"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/dashboard/wms/inventory')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/dashboard/wms/inventory'); } }}
          aria-label="Contenedores en Patio: ver inventario"
        >
          <div className="dp-kpi-label">Contenedores en Patio</div>
          <div className="dp-kpi-value">{kpis.containersInYard}</div>
          <div className="dp-kpi-sub">Ver inventario →</div>
        </div>
      </div>

      {/* Distribution + Timeline */}
      <div className="dp-layout-equal" style={{ marginBottom: 24 }}>
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">bar_chart</span>
              Distribución de Operaciones
            </h2>
          </div>
          {/* Stacked bar */}
          <div style={{ display: 'flex', borderRadius: 6, overflow: 'hidden', height: 16, marginBottom: 16 }}>
            {distEntries.map(({ status, pct }) => (
              <div
                key={status}
                style={{ width: `${pct}%`, background: STATUS_COLOR[status] ?? '#6b7280' }}
                title={`${STATUS_LABEL[status] ?? status}: ${pct}%`}
                aria-label={`${STATUS_LABEL[status] ?? status}: ${pct}%`}
              />
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {distEntries.map(({ status, count, pct }) => (
              <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLOR[status] ?? '#6b7280', flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: 'var(--dp-muted)' }}>
                  {STATUS_LABEL[status] ?? status} <strong style={{ color: 'var(--dp-text)' }}>{count}</strong> ({pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">history</span>
              Actividad Reciente
            </h2>
          </div>
          {activityTimeline.length === 0 ? (
            <div className="dp-empty" style={{ padding: '24px 12px' }}>
              <span className="material-symbols-outlined">history_toggle_off</span>
              <h3>Sin eventos</h3>
              <p>Los eventos aparecerán aquí conforme el sistema registre actividad.</p>
            </div>
          ) : (
            <div className="dp-timeline">
              {activityTimeline.slice(0, 8).map((ev) => {
                const cfg = TYPE_BADGE[ev.type] ?? TYPE_BADGE.general;
                return (
                  <div key={ev.id} className="dp-tl-item">
                    <span className={`dp-badge ${cfg.cls}`} style={{ flexShrink: 0, marginTop: 2 }}>{cfg.label}</span>
                    <div className="dp-tl-body">
                      <div className="dp-tl-date">{new Date(ev.date).toLocaleString('es-VE')}</div>
                      <div className="dp-tl-text">{ev.text}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="dp-card">
        <div className="dp-card-header">
          <h2 className="dp-card-title">
            <span className="material-symbols-outlined">grid_view</span>
            Acceso Rápido por Módulo
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {QUICK_LINKS.map((link) => (
            <button
              key={link.to}
              onClick={() => navigate(link.to)}
              style={{
                background: 'var(--dp-surface)',
                border: '1px solid var(--dp-border)',
                borderTop: `3px solid ${link.topColor}`,
                borderRadius: 10,
                padding: '14px 16px',
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'box-shadow 0.18s, border-color 0.18s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 12px rgba(0,35,111,0.1)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = 'none'; }}
              type="button"
            >
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--dp-navy)', marginBottom: 4 }}>{link.label}</div>
              <div style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{link.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
