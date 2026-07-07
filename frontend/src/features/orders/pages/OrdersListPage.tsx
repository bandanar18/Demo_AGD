import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClientOrders, useProviderSuborders, useClientQuotations } from '../orders.hooks';
import { LogisticsOrder } from '../orders.api';

const STATE_CLS: Record<string, string> = {
  draft:       'dp-badge--neutral',
  confirmed:   'dp-badge--info',
  in_progress: 'dp-badge--warning',
  observed:    'dp-badge--error',
  completed:   'dp-badge--success',
  cancelled:   'dp-badge--neutral',
};

const STATE_LABELS: Record<string, string> = {
  draft:       'Borrador',
  confirmed:   'Confirmada',
  in_progress: 'En Proceso',
  observed:    'Observada',
  completed:   'Completada',
  cancelled:   'Cancelada',
};

const PAY_CLS: Record<string, string> = {
  not_paid:   'dp-badge--warning',
  in_payment: 'dp-badge--info',
  paid:       'dp-badge--success',
  partial:    'dp-badge--orange',
};

const PAY_LABELS: Record<string, string> = {
  not_paid:   'Sin pagar',
  in_payment: 'En proceso',
  paid:       'Pagada',
  partial:    'Parcial',
};

export function OrdersListPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'orders' | 'suborders' | 'quotations'>('orders');

  const { data: clientOrders,     isLoading: loadingOrders } = useClientOrders();
  const { data: providerSuborders, isLoading: loadingSubs   } = useProviderSuborders();
  const { data: clientQuotations, isLoading: loadingQ       } = useClientQuotations();

  const isLoading = loadingOrders || loadingSubs || loadingQ;

  const TABS = [
    { key: 'orders',     label: 'Mis Órdenes',           icon: 'receipt',      count: clientOrders?.length     ?? 0 },
    { key: 'suborders',  label: 'Subórdenes Proveedor',  icon: 'hub',          count: providerSuborders?.length ?? 0 },
    { key: 'quotations', label: 'Cotizaciones',           icon: 'request_quote', count: clientQuotations?.length ?? 0 },
  ] as const;

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Gestión Comercial</span>
          <h1 className="dp-title">Órdenes & Cotizaciones</h1>
          <p className="dp-sub">Historial de órdenes logísticas, subórdenes de proveedor y cotizaciones.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => navigate('/dashboard/services')} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Nueva Cotización
        </button>
      </div>

      <div className="dp-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`dp-tab${tab === t.key ? ' dp-tab--active' : ''}`}
            onClick={() => setTab(t.key)}
            type="button"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: 'middle', marginRight: 5 }}>{t.icon}</span>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando…</p>
        </div>
      ) : tab === 'orders' ? (
        !clientOrders?.length ? (
          <div className="dp-empty">
            <span className="material-symbols-outlined">receipt</span>
            <h3>No tienes órdenes activas</h3>
            <p>Tus órdenes logísticas aparecerán aquí una vez confirmadas.</p>
          </div>
        ) : (
          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>{['# Orden', 'Tipo Operación', 'Total', 'Pago', 'Estado', 'Fecha', ''].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {clientOrders.map((order: LogisticsOrder) => (
                  <tr key={order.id}>
                    <td><code style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>{order.orderNumber}</code></td>
                    <td><span className="dp-badge dp-badge--navy">{order.operationType}</span></td>
                    <td style={{ fontWeight: 600 }}>{order.currencyCode} {parseFloat(order.amountTotal).toLocaleString()}</td>
                    <td><span className={`dp-badge ${PAY_CLS[order.paymentState] ?? 'dp-badge--neutral'}`}>{PAY_LABELS[order.paymentState] ?? order.paymentState}</span></td>
                    <td><span className={`dp-badge ${STATE_CLS[order.state] ?? 'dp-badge--neutral'}`}>{STATE_LABELS[order.state] ?? order.state}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{new Date(order.createdAt).toLocaleDateString('es-VE')}</td>
                    <td><button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => navigate(`/dashboard/orders/${order.id}`)} type="button">Ver →</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === 'suborders' ? (
        !providerSuborders?.length ? (
          <div className="dp-empty">
            <span className="material-symbols-outlined">hub</span>
            <h3>No hay subórdenes asignadas</h3>
            <p>Las subórdenes de proveedor aparecerán aquí cuando se asignen operaciones.</p>
          </div>
        ) : (
          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>{['ID', 'Proveedor', 'Subtotal', 'Estado', 'Fecha'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {providerSuborders.map((sub: any) => (
                  <tr key={sub.id}>
                    <td><code style={{ fontFamily: 'monospace', fontSize: 12 }}>#{sub.id}</code></td>
                    <td>{sub.providerId ?? '—'}</td>
                    <td style={{ fontWeight: 600 }}>{sub.subtotal ? parseFloat(sub.subtotal).toLocaleString() : '—'}</td>
                    <td><span className={`dp-badge ${STATE_CLS[sub.state] ?? 'dp-badge--neutral'}`}>{STATE_LABELS[sub.state] ?? sub.state ?? 'Borrador'}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('es-VE') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        !clientQuotations?.length ? (
          <div className="dp-empty">
            <span className="material-symbols-outlined">request_quote</span>
            <h3>No tienes cotizaciones registradas</h3>
            <p>Busca servicios en el marketplace para solicitar tu primera cotización.</p>
          </div>
        ) : (
          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>{['# Cotización', 'Tipo', 'Total', 'Estado', 'Válida hasta', ''].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {clientQuotations.map((q: any) => (
                  <tr key={q.id}>
                    <td><code style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--dp-navy)' }}>{q.quotationNumber}</code></td>
                    <td><span className="dp-badge dp-badge--navy">{q.operationType}</span></td>
                    <td style={{ fontWeight: 600 }}>{q.currencyCode} {parseFloat(q.amountTotal ?? 0).toLocaleString()}</td>
                    <td><span className={`dp-badge ${STATE_CLS[q.state] ?? 'dp-badge--neutral'}`}>{STATE_LABELS[q.state] ?? q.state}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{q.validUntil ? new Date(q.validUntil).toLocaleDateString('es-VE') : '—'}</td>
                    <td><button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => navigate(`/dashboard/quotations/${q.id}`)} type="button">Ver →</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
