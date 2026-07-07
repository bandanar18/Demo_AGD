import { useProviderQuotations } from '../orders.hooks';
import { useNavigate } from 'react-router-dom';

const STATE_LABEL: Record<string, string> = {
  draft:     'Borrador',
  requested: 'Por cotizar',
  sent:      'Cotizado',
  accepted:  'Aceptado',
  rejected:  'Rechazado',
  expired:   'Expirado',
  cancelled: 'Cancelado',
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

export function ProviderQuotationsPage() {
  const navigate = useNavigate();
  const { data: quotations, isLoading } = useProviderQuotations();

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Portal Proveedor</span>
          <h1 className="dp-title">Solicitudes Recibidas (RFQ)</h1>
          <p className="dp-sub">Responde a los clientes cotizando tus servicios logísticos.</p>
          <div className="dp-divider" />
        </div>
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando solicitudes…</p></div>
      ) : !quotations?.length ? (
        <div className="dp-empty" style={{ minHeight: 300 }}>
          <span className="material-symbols-outlined">inbox</span>
          <h3>No tienes solicitudes pendientes</h3>
          <p>Las solicitudes de cotización de clientes aparecerán aquí.</p>
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>Cotización</th>
                <th>Cliente</th>
                <th>Operación</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {quotations.map((q) => {
                const total = parseFloat(q.amountTotal);
                const isRequested = q.state === 'requested';
                return (
                  <tr
                    key={q.id}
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
                    <td style={{ color: 'var(--dp-text)', fontSize: 13 }}>
                      {q.clientName ?? '—'}
                    </td>
                    <td>
                      <span className="dp-badge dp-badge--navy">
                        {OP_LABELS[q.operationType] ?? q.operationType}
                      </span>
                    </td>
                    <td>
                      <span className={`dp-badge ${STATE_CLS[q.state] ?? 'dp-badge--neutral'}`}>
                        {STATE_LABEL[q.state] ?? q.state}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, textAlign: 'right' }}>
                      {total > 0
                        ? `${q.currencyCode} ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        : <span style={{ color: 'var(--dp-muted)', fontWeight: 400 }}>Pendiente</span>}
                    </td>
                    <td>
                      <button
                        className={isRequested ? 'dp-btn dp-btn--primary dp-btn--sm' : 'dp-btn dp-btn--ghost dp-btn--sm'}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/quotations/${q.id}`); }}
                      >
                        {isRequested ? 'Cotizar →' : 'Ver detalle →'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
