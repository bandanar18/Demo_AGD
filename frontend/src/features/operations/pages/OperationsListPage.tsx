import { useState } from 'react';
import { useClientCases, useOperations } from '../operations.hooks';
import { useNavigate } from 'react-router-dom';

const STATUS_LABELS: Record<string, string> = {
  draft:             'Borrador',
  open:              'Activo',
  document_review:   'Rev. Documental',
  customs_clearance: 'Aduana',
  agd_reception:     'Recepción AGD',
  in_transit:        'En Tránsito',
  completed:         'Completado',
  cancelled:         'Cancelado',
};

const STATUS_CLS: Record<string, string> = {
  draft:             'dp-badge--neutral',
  open:              'dp-badge--info',
  document_review:   'dp-badge--warning',
  customs_clearance: 'dp-badge--navy',
  agd_reception:     'dp-badge--navy',
  in_transit:        'dp-badge--info',
  completed:         'dp-badge--success',
  cancelled:         'dp-badge--error',
};

const TABS = [
  { key: 'cases',  label: 'Expedientes (FUR)',  icon: 'folder_open' },
  { key: 'import', label: 'Importaciones',        icon: 'flight_land' },
  { key: 'export', label: 'Exportaciones',        icon: 'flight_takeoff' },
] as const;

type Tab = 'cases' | 'import' | 'export';

export function OperationsListPage() {
  const navigate  = useNavigate();
  const [tab, setTab] = useState<Tab>('cases');

  const { data: cases,      isLoading: casesLoading } = useClientCases();
  const { data: operations, isLoading: opsLoading   } = useOperations(tab === 'cases' ? 'import' : tab);
  const isLoading = tab === 'cases' ? casesLoading : opsLoading;

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Operaciones Logísticas</span>
          <h1 className="dp-title">Expedientes Logísticos</h1>
          <p className="dp-sub">Vista unificada de tus operaciones, documentos y estado aduanero.</p>
          <div className="dp-divider" />
        </div>
      </div>

      {/* Tabs */}
      <div className="dp-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`dp-tab${tab === t.key ? ' dp-tab--active' : ''}`}
            onClick={() => setTab(t.key)}
            type="button"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: 'middle', marginRight: 5 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando expedientes…</p>
        </div>
      ) : tab === 'cases' ? (
        !cases?.length ? (
          <div className="dp-empty">
            <span className="material-symbols-outlined">folder_open</span>
            <h3>Sin expedientes activos</h3>
            <p>Los expedientes se crean automáticamente al confirmar una orden de servicio.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {cases.map((c) => (
              <div
                key={c.id}
                className="dp-action-tile"
                onClick={() => navigate(`/dashboard/operations/cases/${c.id}`)}
                style={{ cursor: 'pointer', gap: 10 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14, color: 'var(--dp-navy)' }}>
                    {c.furCode}
                  </span>
                  <span className={`dp-badge ${STATUS_CLS[c.status] ?? 'dp-badge--neutral'}`}>
                    {STATUS_LABELS[c.status] ?? c.status}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 12, color: 'var(--dp-muted)' }}>
                  <span className="dp-badge dp-badge--neutral">
                    {c.operationType === 'import' ? 'Importación' : 'Exportación'}
                  </span>
                  {c.portOfLoading && c.portOfDischarge && (
                    <span>{c.portOfLoading} → {c.portOfDischarge}</span>
                  )}
                  {c.incoterm && <span>INCOTERM: {c.incoterm}</span>}
                </div>

                {c.siduneaState && (
                  <span className="dp-badge dp-badge--info">SIDUNEA: {c.siduneaState}</span>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--dp-muted)', marginTop: 4 }}>
                  {c.eta && <span>ETA {new Date(c.eta).toLocaleDateString('es-VE')}</span>}
                  <span style={{ color: 'var(--dp-orange)', fontWeight: 600 }}>Ver expediente →</span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        !operations?.length ? (
          <div className="dp-empty">
            <span className="material-symbols-outlined">{tab === 'import' ? 'flight_land' : 'flight_takeoff'}</span>
            <h3>Sin operaciones</h3>
            <p>No tienes operaciones de {tab === 'import' ? 'importación' : 'exportación'} activas.</p>
          </div>
        ) : (
          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>
                  <th>N° Operación</th>
                  <th>Puerto Carga</th>
                  <th>Puerto Descarga</th>
                  <th>Estado</th>
                  <th>SIDUNEA</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {operations.map((op: any) => (
                  <tr
                    key={op.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/dashboard/operations/${op.id}`)}
                  >
                    <td style={{ fontWeight: 700 }}>{op.operationNumber}</td>
                    <td>{op.portOfLoading ?? '—'}</td>
                    <td>{op.portOfDischarge ?? op.portOfDestination ?? '—'}</td>
                    <td>
                      <span className={`dp-badge ${STATUS_CLS[op.status] ?? 'dp-badge--neutral'}`}>
                        {STATUS_LABELS[op.status] ?? op.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>{op.siduneaState ?? '—'}</td>
                    <td>
                      <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button">
                        Ver →
                      </button>
                    </td>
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
