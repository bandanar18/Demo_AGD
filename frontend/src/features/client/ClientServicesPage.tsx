import { useNavigate } from 'react-router-dom';
import { useClientOrders } from '@/features/orders/orders.hooks';
import type { LogisticsOrder } from '@/features/orders/orders.api';
import { useOperationById, useOperations } from '@/features/operations/operations.hooks';
import type { DocumentChecklistItem, ExportOperation, ImportOperation } from '@/features/operations/operations.api';

const OP_LABELS: Record<string, string> = {
  import:         'Importación',
  export:         'Exportación',
  transit:        'Tránsito',
  reexport:       'Re-exportación',
  bonded_storage: 'Depósito aduanero',
};

const STATE_LABEL: Record<string, string> = {
  draft:       'Borrador',
  confirmed:   'Confirmado',
  in_progress: 'En curso',
  observed:    'Con observaciones',
  completed:   'Finalizado',
  cancelled:   'Cancelado',
};
const STATE_CLS: Record<string, string> = {
  draft:       'dp-badge--neutral',
  confirmed:   'dp-badge--info',
  in_progress: 'dp-badge--warning',
  observed:    'dp-badge--error',
  completed:   'dp-badge--success',
  cancelled:   'dp-badge--neutral',
};

const OP_STATUS_CLS: Record<string, string> = {
  draft: 'dp-badge--neutral',
  in_transit: 'dp-badge--info',
  in_customs: 'dp-badge--warning',
  completed: 'dp-badge--success',
  cancelled: 'dp-badge--neutral',
};

function getChecklistProgress(checklist?: DocumentChecklistItem[]) {
  const docs = checklist ?? [];
  if (!docs.length) return { total: 0, approved: 0, uploaded: 0, pct: 0 };
  const approved = docs.filter((doc) => (doc.documentStatus ?? doc.validationState) === 'approved').length;
  const uploaded = docs.filter((doc) => !!doc.attachmentName || ['uploaded', 'under_review', 'approved'].includes(doc.documentStatus ?? doc.validationState)).length;
  return { total: docs.length, approved, uploaded, pct: Math.round((approved / docs.length) * 100) };
}

function OperationServiceRow({ op, type }: { op: ImportOperation | ExportOperation; type: 'import' | 'export' }) {
  const navigate = useNavigate();
  const { data: detail } = useOperationById(String(op.id));
  const progress = getChecklistProgress(detail?.checklist ?? op.checklist);
  const destination = type === 'import'
    ? (op as ImportOperation).portOfDischarge
    : (op as ExportOperation).portOfDestination;

  return (
    <article className="client-service-tracker-card">
      <div>
        <span className="dp-overline">{OP_LABELS[type]}</span>
        <h3>{op.operationNumber}</h3>
        <p>{op.portOfLoading ?? 'Origen no definido'} → {destination ?? 'Destino no definido'}</p>
      </div>
      <div className="client-service-progress-block">
        <div className="client-service-progress-head">
          <span>Avance documental</span>
          <strong>{progress.pct}%</strong>
        </div>
        <div className="dp-progress-track"><div className="dp-progress-fill" style={{ width: `${progress.pct}%` }} /></div>
        <small>{progress.uploaded}/{progress.total} documentos cargados · {progress.approved} aprobados</small>
      </div>
      <div className="client-service-row-actions">
        <span className={`dp-badge ${OP_STATUS_CLS[op.status] ?? 'dp-badge--info'}`}>{op.status}</span>
        <button className="dp-btn dp-btn--orange dp-btn--sm" type="button" onClick={() => navigate(`/dashboard/operations/${op.id}`)}>
          Ver avance y documentos
        </button>
      </div>
    </article>
  );
}

export function ClientServicesPage() {
  const navigate  = useNavigate();
  const { data: orders, isLoading } = useClientOrders();
  const { data: importOps, isLoading: isLoadingImports } = useOperations('import');
  const { data: exportOps, isLoading: isLoadingExports } = useOperations('export');

  const active   = (orders ?? []).filter((o: LogisticsOrder) => ['confirmed', 'in_progress', 'observed'].includes(o.state));
  const finished = (orders ?? []).filter((o: LogisticsOrder) => ['completed', 'cancelled'].includes(o.state));
  const operationsLoading = isLoadingImports || isLoadingExports;
  const activeOperations = [
    ...(importOps ?? []).map((op) => ({ op, type: 'import' as const })),
    ...(exportOps ?? []).map((op) => ({ op, type: 'export' as const })),
  ];

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Portal Cliente</span>
          <h1 className="dp-title">Mis Servicios</h1>
          <p className="dp-sub">Servicios contratados, avance operativo y documentos subidos por el agente.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" type="button" onClick={() => navigate('/marketplace')}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>search</span>
          Buscar servicios
        </button>
      </div>

      {operationsLoading ? (
        <div className="dp-loading" style={{ minHeight: 280 }}>
          <div className="dp-loading-spinner" />
          <p>Cargando avance de servicios…</p>
        </div>
      ) : activeOperations.length > 0 ? (
        <section style={{ marginBottom: 32 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 17 }}>timeline</span>
            Servicios en curso con trazabilidad
            <span className="dp-badge dp-badge--info" style={{ marginLeft: 4 }}>{activeOperations.length}</span>
          </h2>
          <div className="client-service-tracker-grid">
            {activeOperations.map(({ op, type }) => <OperationServiceRow key={`${type}-${op.id}`} op={op} type={type} />)}
          </div>
        </section>
      ) : null}

      {isLoading ? (
        <div className="dp-loading" style={{ minHeight: 280 }}>
          <div className="dp-loading-spinner" />
          <p>Cargando servicios…</p>
        </div>
      ) : !orders?.length && activeOperations.length === 0 ? (
        <div className="dp-empty" style={{ minHeight: 320 }}>
          <span className="material-symbols-outlined">work_history</span>
          <h3>Aún no tienes servicios registrados</h3>
          <p>Cuando aceptes una cotización, tu servicio aparecerá aquí.</p>
          <button className="dp-btn dp-btn--orange" type="button" onClick={() => navigate('/marketplace')}>
            Explorar el catálogo
          </button>
        </div>
      ) : (
        <>
          {/* Commercial orders */}
          {active.length > 0 && (
            <section style={{ marginBottom: 32 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 17 }}>work_history</span>
                En curso
                <span className="dp-badge dp-badge--info" style={{ marginLeft: 4 }}>{active.length}</span>
              </h2>
              <div className="dp-table-wrap">
                <table className="dp-table">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Tipo de operación</th>
                      <th>Estado</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                      <th>Fecha</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.map((order: LogisticsOrder) => {
                      const total = parseFloat(order.amountTotal);
                      return (
                        <tr key={order.id}>
                          <td style={{ fontWeight: 700, color: 'var(--dp-navy)', fontFamily: 'monospace' }}>
                            {order.orderNumber}
                          </td>
                          <td>
                            <span className="dp-badge dp-badge--navy">
                              {OP_LABELS[order.operationType] ?? order.operationType}
                            </span>
                          </td>
                          <td>
                            <span className={`dp-badge ${STATE_CLS[order.state] ?? 'dp-badge--neutral'}`}>
                              {STATE_LABEL[order.state] ?? order.state}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right' }}>
                            {total > 0
                              ? `${order.currencyCode} ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                              : <span style={{ color: 'var(--dp-muted)', fontWeight: 400 }}>—</span>}
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>
                            {new Date(order.createdAt).toLocaleDateString('es-VE')}
                          </td>
                          <td>
                            <button
                              className="dp-btn dp-btn--ghost dp-btn--sm"
                              type="button"
                              onClick={() => navigate('/dashboard/quotations/client')}
                            >
                              Ver cotizaciones →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Finished services */}
          {finished.length > 0 && (
            <section>
              <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 17 }}>history</span>
                Historial
                <span className="dp-badge dp-badge--neutral" style={{ marginLeft: 4 }}>{finished.length}</span>
              </h2>
              <div className="dp-table-wrap">
                <table className="dp-table">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Tipo de operación</th>
                      <th>Estado</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {finished.map((order: LogisticsOrder) => {
                      const total = parseFloat(order.amountTotal);
                      return (
                        <tr key={order.id}>
                          <td style={{ fontWeight: 700, color: 'var(--dp-navy)', fontFamily: 'monospace' }}>
                            {order.orderNumber}
                          </td>
                          <td>
                            <span className="dp-badge dp-badge--navy">
                              {OP_LABELS[order.operationType] ?? order.operationType}
                            </span>
                          </td>
                          <td>
                            <span className={`dp-badge ${STATE_CLS[order.state] ?? 'dp-badge--neutral'}`}>
                              {STATE_LABEL[order.state] ?? order.state}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right' }}>
                            {total > 0
                              ? `${order.currencyCode} ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                              : <span style={{ color: 'var(--dp-muted)', fontWeight: 400 }}>—</span>}
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>
                            {new Date(order.createdAt).toLocaleDateString('es-VE')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
