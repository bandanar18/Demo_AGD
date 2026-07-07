import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClientQuotations } from '../orders.hooks';
import type { Quotation } from '../orders.api';

const ACTIVE_STATES  = new Set(['requested', 'sent']);
const ARCHIVE_STATES = new Set(['accepted', 'rejected', 'expired', 'cancelled']);

const STATE_LABEL: Record<string, string> = {
  draft:     'Borrador',
  requested: 'En revisión',
  sent:      'Lista para aceptar',
  accepted:  'Aceptada',
  rejected:  'Rechazada',
  expired:   'Expirada',
  cancelled: 'Cancelada',
};
const STATE_CLS: Record<string, string> = {
  draft:     'dp-badge--neutral',
  requested: 'dp-badge--warning',
  sent:      'dp-badge--info',
  accepted:  'dp-badge--success',
  rejected:  'dp-badge--error',
  expired:   'dp-badge--neutral',
  cancelled: 'dp-badge--neutral',
};
const OP_LABELS: Record<string, string> = {
  import:         'Importación',
  export:         'Exportación',
  transit:        'Tránsito',
  reexport:       'Re-exportación',
  bonded_storage: 'Depósito aduanero',
};

type Tab = 'activas' | 'archivadas';

function QuotationRow({ q }: { q: Quotation }) {
  const navigate  = useNavigate();
  const isSent    = q.state === 'sent';
  const total     = parseFloat(q.amountTotal);

  return (
    <tr
      style={{ cursor: 'pointer' }}
      onClick={() => navigate(`/dashboard/quotations/${q.id}`)}
    >
      <td>
        <div style={{ fontWeight: 700, color: 'var(--dp-navy)', fontFamily: 'monospace', fontSize: 13 }}>
          {q.quotationNumber}
        </div>
        <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 2 }}>
          {new Date(q.createdAt).toLocaleDateString('es-VE')}
        </div>
      </td>
      <td>
        <span className="dp-badge dp-badge--navy">{OP_LABELS[q.operationType] ?? q.operationType}</span>
      </td>
      <td>
        <span className={`dp-badge ${STATE_CLS[q.state] ?? 'dp-badge--neutral'}`}>
          {STATE_LABEL[q.state] ?? q.state}
        </span>
      </td>
      <td style={{ fontWeight: 700, color: 'var(--dp-text)', textAlign: 'right' }}>
        {total > 0
          ? `${q.currencyCode} ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
          : <span style={{ color: 'var(--dp-muted)', fontWeight: 400 }}>Pendiente</span>}
      </td>
      <td>
        <button
          className={isSent ? 'dp-btn dp-btn--orange dp-btn--sm' : 'dp-btn dp-btn--ghost dp-btn--sm'}
          type="button"
          onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/quotations/${q.id}`); }}
        >
          {isSent ? 'Revisar y aceptar →' : 'Ver detalle →'}
        </button>
      </td>
    </tr>
  );
}

export function ClientQuotationsPage() {
  const navigate = useNavigate();
  const { data: quotations, isLoading } = useClientQuotations();
  const [tab, setTab] = useState<Tab>('activas');

  const active   = (quotations ?? []).filter((q) => ACTIVE_STATES.has(q.state));
  const archived = (quotations ?? []).filter((q) => ARCHIVE_STATES.has(q.state));
  const pendingN = (quotations ?? []).filter((q) => q.state === 'sent').length;
  const visible  = tab === 'activas' ? active : archived;


  return (
    <div className="dp-page">
      {/* Header */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Portal Cliente</span>
          <h1 className="dp-title">Mis Cotizaciones</h1>
          <p className="dp-sub">Solicitudes enviadas a proveedores logísticos y su estado actual.</p>
          <div className="dp-divider" />
        </div>
        <button
          className="dp-btn dp-btn--orange"
          type="button"
          onClick={() => navigate('/marketplace')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>search</span>
          Buscar servicios
        </button>
      </div>

      {/* Pending acceptance alert */}
      {pendingN > 0 && (
        <div className="dp-alert dp-alert--info" style={{ marginBottom: 24 }}>
          <span className="material-symbols-outlined">notifications_active</span>
          <div>
            <strong>
              {pendingN === 1
                ? '1 cotización tiene precio disponible y espera tu aceptación'
                : `${pendingN} cotizaciones tienen precio disponible y esperan tu aceptación`}
            </strong>
            <p style={{ margin: '3px 0 0', fontSize: 12 }}>
              Una vez aceptes, se genera automáticamente la orden de servicio.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="dp-segmented">
        <button
          type="button"
          className={`dp-seg-btn${tab === 'activas' ? ' dp-seg-btn--active' : ''}`}
          onClick={() => setTab('activas')}
        >
          Activas
          {active.length > 0 && <span className="dp-seg-count">{active.length}</span>}
        </button>
        <button
          type="button"
          className={`dp-seg-btn${tab === 'archivadas' ? ' dp-seg-btn--active' : ''}`}
          onClick={() => setTab('archivadas')}
        >
          Archivadas
          {archived.length > 0 && <span className="dp-seg-count">{archived.length}</span>}
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="dp-loading" style={{ minHeight: 200 }}>
          <div className="dp-loading-spinner" />
          <p>Cargando cotizaciones…</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="dp-empty" style={{ minHeight: 280 }}>
          <span className="material-symbols-outlined">
            {tab === 'activas' ? 'request_quote' : 'archive'}
          </span>
          <h3>
            {tab === 'activas'
              ? 'No tienes cotizaciones activas'
              : 'No tienes cotizaciones archivadas'}
          </h3>
          <p>
            {tab === 'activas'
              ? 'Explora el catálogo y solicita tu primera cotización.'
              : 'Las cotizaciones aceptadas, rechazadas o expiradas aparecerán aquí.'}
          </p>
          {tab === 'activas' && (
            <button
              className="dp-btn dp-btn--orange"
              type="button"
              onClick={() => navigate('/marketplace')}
            >
              Explorar el catálogo
            </button>
          )}
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>Cotización</th>
                <th>Tipo de operación</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((q) => <QuotationRow key={q.id} q={q} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
