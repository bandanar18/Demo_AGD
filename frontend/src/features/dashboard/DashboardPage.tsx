import { useDashboardMetrics } from '../analytics/analytics.hooks';
import { useNavigate } from 'react-router-dom';

const DOT_COLOR: Record<string, string> = {
  document: 'dp-tl-dot--navy',
  wms:      'dp-tl-dot--success',
  billing:  'dp-tl-dot--orange',
  risk:     'dp-tl-dot--error',
  default:  'dp-tl-dot--neutral',
};

const BAR_COLOR: Record<string, string> = {
  draft:      '#94a3b8',
  in_transit: '#3b82f6',
  in_customs: '#d97706',
  completed:  '#12a05c',
};

export function DashboardPage() {
  const { data, isLoading } = useDashboardMetrics();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="dp-page">
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Inicializando Torre de Control…</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="dp-page">
        <div className="dp-empty">
          <span className="material-symbols-outlined">error_outline</span>
          <h3>Error cargando métricas</h3>
          <p>No se pudieron cargar los datos del dashboard. Intente nuevamente.</p>
        </div>
      </div>
    );
  }

  const { kpis, activityTimeline, operationsDistribution } = data;
  const formatMoney = (val: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: kpis.currency }).format(val);

  const totalOps = kpis.activeOperations || 1;
  const bars = [
    { label: 'Borrador',            key: 'draft',      val: operationsDistribution.draft },
    { label: 'En Tránsito',         key: 'in_transit', val: operationsDistribution.in_transit },
    { label: 'En Aduana / Puerto',  key: 'in_customs', val: operationsDistribution.in_customs },
    { label: 'Completadas',         key: 'completed',  val: operationsDistribution.completed },
  ];

  return (
    <div className="dp-page">
      {/* Header */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Visión Global</span>
          <h1 className="dp-title">Control Tower B2B</h1>
          <p className="dp-sub">Monitoreo en tiempo real de operaciones logísticas, inventario y finanzas.</p>
          <div className="dp-divider" />
        </div>
      </div>

      {/* KPIs */}
      <div className="dp-kpi-grid">
        <div
          className="dp-kpi-card dp-kpi-card--link"
          onClick={() => navigate('/dashboard/operations')}
        >
          <div className="dp-kpi-label">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>folder_open</span>
            Expedientes Activos
          </div>
          <div className="dp-kpi-value">{kpis.activeOperations}</div>
          <div className="dp-kpi-sub">Ver todos →</div>
        </div>

        <div
          className="dp-kpi-card dp-kpi-card--link"
          onClick={() => navigate('/dashboard/wms/inventory')}
        >
          <div className="dp-kpi-label">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>inventory_2</span>
            Contenedores en Patio
          </div>
          <div className="dp-kpi-value">{kpis.containersInYard}</div>
          <div className="dp-kpi-sub">Ver inventario →</div>
        </div>

        <div
          className={`dp-kpi-card dp-kpi-card--link${kpis.pendingAlerts > 0 ? ' dp-kpi-card--error' : ' dp-kpi-card--success'}`}
          onClick={() => navigate('/dashboard/risk/alerts')}
        >
          <div className="dp-kpi-label">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>warning</span>
            Alertas de Riesgo
          </div>
          <div className={`dp-kpi-value${kpis.pendingAlerts > 0 ? ' dp-kpi-value--error' : ' dp-kpi-value--success'}`}>
            {kpis.pendingAlerts}
          </div>
          <div className="dp-kpi-sub">{kpis.pendingAlerts > 0 ? 'Requieren atención' : 'Sin alertas activas'}</div>
        </div>

        <div className={`dp-kpi-card${kpis.totalDebt > 0 ? ' dp-kpi-card--warning' : ' dp-kpi-card--success'}`}>
          <div className="dp-kpi-label">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>account_balance_wallet</span>
            Deuda Pendiente Local
          </div>
          <div className={`dp-kpi-value${kpis.totalDebt > 0 ? ' dp-kpi-value--warning' : ' dp-kpi-value--success'}`}>
            {formatMoney(kpis.totalDebt)}
          </div>
          <div className="dp-kpi-sub">{kpis.totalDebt > 0 ? 'Revisar facturación' : 'Al día'}</div>
        </div>
      </div>

      {/* Main content */}
      <div className="dp-layout-2">
        {/* Left: Distribution */}
        <div className="dp-stack">
          <div className="dp-card">
            <div className="dp-card-header">
              <h2 className="dp-card-title">
                <span className="material-symbols-outlined">pie_chart</span>
                Distribución de Operaciones
              </h2>
            </div>
            <div className="dp-bar-chart">
              {bars.map((b) => (
                <div className="dp-bar-row" key={b.key}>
                  <span className="dp-bar-label">{b.label}</span>
                  <div className="dp-bar-track">
                    <div
                      className="dp-bar-fill"
                      style={{ width: `${(b.val / totalOps) * 100}%`, background: BAR_COLOR[b.key] }}
                    />
                  </div>
                  <span className="dp-bar-val">{b.val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="dp-card">
            <div className="dp-card-header">
              <h2 className="dp-card-title">
                <span className="material-symbols-outlined">bolt</span>
                Acciones Rápidas
              </h2>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button className="dp-btn dp-btn--primary" onClick={() => navigate('/dashboard/operations')}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>folder_open</span>
                Expedientes
              </button>
              <button className="dp-btn dp-btn--ghost" onClick={() => navigate('/dashboard/quotations/client')}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>request_quote</span>
                Cotizaciones
              </button>
              <button className="dp-btn dp-btn--ghost" onClick={() => navigate('/dashboard/orders')}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>assignment</span>
                Órdenes
              </button>
              <button className="dp-btn dp-btn--ghost" onClick={() => navigate('/dashboard/analytics')}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>analytics</span>
                Analytics
              </button>
            </div>
          </div>
        </div>

        {/* Right: Timeline */}
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">history</span>
              Actividad Reciente
            </h2>
          </div>
          {activityTimeline.length === 0 ? (
            <div className="dp-empty">
              <span className="material-symbols-outlined">history_toggle_off</span>
              <h3>Sin actividad reciente</h3>
              <p>Los eventos aparecerán aquí conforme se registren operaciones.</p>
            </div>
          ) : (
            <div className="dp-timeline">
              {activityTimeline.map((ev) => (
                <div key={ev.id} className="dp-tl-item">
                  <div className={`dp-tl-dot ${DOT_COLOR[ev.type] ?? DOT_COLOR.default}`} />
                  <div className="dp-tl-body">
                    <div className="dp-tl-date">{new Date(ev.date).toLocaleString('es-VE')}</div>
                    <div className="dp-tl-text">{ev.text}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
