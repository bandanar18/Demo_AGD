import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCaseById } from '../operations.hooks';
import type { DocumentChecklistItem } from '../operations.api';
import { CanalStatusPanel } from '../../shipping/components/CanalStatusPanel';
import { TransportTrackingTimeline } from '../../tos/components/TransportTrackingTimeline';

const FOLDERS = [
  { num: '01', name: 'Arribo y Buque',       docCodes: ['VESSEL_NOTICE', 'AGENT_NOMINATION', 'ARRIVAL_NOTICE'] },
  { num: '02', name: 'Manifiesto',            docCodes: ['MANIFEST', 'MANIFEST_CORRECTION'] },
  { num: '03', name: 'Transporte',            docCodes: ['BL', 'SEA_WAYBILL', 'TELEX_RELEASE'] },
  { num: '04', name: 'Comercial',             docCodes: ['COMMERCIAL_INVOICE', 'PACKING_LIST', 'CERTIFICATE_OF_ORIGIN'] },
  { num: '05', name: 'DAI / DUA / DVA',       docCodes: ['DAI', 'DUA_IMPORT', 'DUA_EXPORT', 'DVA'] },
  { num: '06', name: 'Permisos y Licencias',  docCodes: ['SANIDAD', 'INA', 'MIN_COMERCIO', 'SENIAT_AUT'] },
  { num: '07', name: 'Recepción AGD',         docCodes: ['RECEPTION_ACT', 'SEAL_CERT', 'WEIGHT_TICKET'] },
  { num: '08', name: 'Inventario',            docCodes: ['INVENTORY_ENTRY', 'LOCATION_ASSIGN'] },
  { num: '09', name: 'Reconocimiento',        docCodes: ['INSPECTION_ACT', 'SAMPLES_CERT'] },
  { num: '10', name: 'Liquidación',           docCodes: ['TARIFF_CALC', 'TAX_SETTLEMENT', 'BANK_DEBIT_NOTE'] },
  { num: '11', name: 'Levante',               docCodes: ['RELEASE_ORDER', 'CUSTOM_CLEARANCE'] },
  { num: '12', name: 'Despacho',              docCodes: ['EXIT_PASS', 'DELIVERY_ORDER', 'TRANSPORT_ORDER'] },
  { num: '13', name: 'Incidencias',           docCodes: ['INCIDENT_REPORT', 'HOLD_ORDER', 'DAMAGE_REPORT'] },
  { num: '14', name: 'Abandono / Remate',     docCodes: ['ABANDONMENT_NOTICE', 'AUCTION_ORDER'] },
  { num: '15', name: 'Auditoría',             docCodes: ['AUDIT_TRAIL', 'CROSS_AUDIT'] },
];

const DOC_STATUS_CLS: Record<string, string> = {
  pending:      'dp-badge--neutral',
  uploaded:     'dp-badge--info',
  under_review: 'dp-badge--warning',
  approved:     'dp-badge--success',
  rejected:     'dp-badge--error',
};

const DOC_DOT_COLOR: Record<string, string> = {
  pending:      'var(--dp-muted)',
  uploaded:     '#3b82f6',
  under_review: 'var(--dp-warning)',
  approved:     'var(--dp-success)',
  rejected:     'var(--dp-error)',
};

const SEMAPHORE_CLS: Record<string, string> = {
  green:  'dp-kpi-card--success',
  yellow: 'dp-kpi-card--warning',
  red:    'dp-kpi-card--error',
  grey:   '',
};

function DocRow({ item }: { item: DocumentChecklistItem }) {
  const dotColor = DOC_DOT_COLOR[item.validationState] ?? 'var(--dp-muted)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--dp-surface)', borderRadius: 8, border: '1px solid var(--dp-border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: dotColor }} />
        <code style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.documentTypeCode}</code>
        {item.mandatory && <span style={{ fontSize: 10, color: 'var(--dp-warning)', fontWeight: 700 }}>*obligatorio</span>}
      </div>
      <span className={`dp-badge ${DOC_STATUS_CLS[item.validationState] ?? 'dp-badge--neutral'}`}>{item.validationState}</span>
    </div>
  );
}

export function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeFolder, setActiveFolder] = useState(0);
  const { data: logisticsCase, isLoading } = useCaseById(Number(id));

  if (isLoading) return <div className="dp-loading" style={{ padding: 60 }}><div className="dp-loading-spinner" /><p>Cargando expediente…</p></div>;
  if (!logisticsCase) return (
    <div className="dp-page"><div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Expediente no encontrado.</span></div></div>
  );

  const semColor   = logisticsCase.semaphore?.status ?? 'grey';
  const folder     = FOLDERS[activeFolder];
  const folderDocs = (logisticsCase.checklist ?? []).filter((d) =>
    folder.docCodes.some((code) => d.documentTypeCode.startsWith(code.split('_')[0]))
  );
  const totalDocs    = logisticsCase.checklist?.length ?? 0;
  const approvedDocs = logisticsCase.checklist?.filter((d) => d.validationState === 'approved').length ?? 0;
  const pct          = totalDocs > 0 ? Math.round((approvedDocs / totalDocs) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top bar */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 24px', borderBottom: '2px solid var(--dp-navy)', background: '#fff' }}>
        <button className="dp-btn dp-btn--link" onClick={() => navigate('/dashboard/operations')} type="button" style={{ padding: 0, fontWeight: 600 }}>
          ← Expedientes
        </button>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12 }}>
          <code style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 18, color: 'var(--dp-navy)' }}>{logisticsCase.furCode}</code>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--dp-muted)', letterSpacing: '0.08em' }}>
            {logisticsCase.operationType === 'import' ? 'IMPORTACIÓN' : 'EXPORTACIÓN'}
          </span>
        </div>
        <div className={`dp-kpi-card ${SEMAPHORE_CLS[semColor] ?? ''}`} style={{ padding: '6px 16px', fontSize: 12, fontWeight: 700 }}>
          {logisticsCase.semaphore?.status?.toUpperCase() ?? 'SIN EVAL'}
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar: 15 folders */}
        <nav style={{ borderRight: '1px solid var(--dp-border)', padding: '16px 0', overflowY: 'auto', display: 'flex', flexDirection: 'column', background: '#faf8ff' }}>
          <p className="dp-overline" style={{ padding: '0 12px 8px', margin: 0 }}>Carpetas del Expediente</p>
          {FOLDERS.map((f, i) => {
            const fDocs    = (logisticsCase.checklist ?? []).filter((d) =>
              f.docCodes.some((code) => d.documentTypeCode.startsWith(code.split('_')[0]))
            );
            const fApproved = fDocs.filter((d) => d.validationState === 'approved').length;
            const fTotal    = fDocs.length;
            const isDone    = fTotal > 0 && fApproved === fTotal;
            const isActive  = activeFolder === i;
            return (
              <button key={f.num} type="button"
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 12px', border: 'none', textAlign: 'left', width: '100%', fontSize: 12, cursor: 'pointer',
                  background: isActive ? 'rgba(0,35,111,0.08)' : 'transparent',
                  color: isDone ? 'var(--dp-success)' : isActive ? 'var(--dp-navy)' : 'var(--dp-muted)',
                  fontWeight: isActive ? 700 : 400,
                  borderLeft: isActive ? '3px solid var(--dp-navy)' : '3px solid transparent',
                }}
                onClick={() => setActiveFolder(i)}
              >
                <code style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11, minWidth: 20 }}>{f.num}</code>
                <span style={{ flex: 1 }}>{f.name}</span>
                {fTotal > 0 && (
                  <span style={{ fontSize: 10, color: isDone ? 'var(--dp-success)' : 'var(--dp-muted)', fontFamily: 'monospace' }}>
                    {fApproved}/{fTotal}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Main content */}
        <main style={{ padding: 24, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Progress bar */}
          <div className="dp-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: 'var(--dp-muted)' }}>Progreso documental global</span>
                <strong style={{ fontSize: 18, color: 'var(--dp-navy)' }}>{pct}%</strong>
              </div>
              <div className="dp-progress-track">
                <div className="dp-progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--dp-muted)', marginTop: 6 }}>{approvedDocs} de {totalDocs} documentos aprobados</div>
            </div>
          </div>

          {/* Active folder */}
          <div className="dp-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <span className="dp-badge dp-badge--navy">{folder.num}</span>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{folder.name}</h2>
            </div>
            {folderDocs.length === 0 ? (
              <div>
                <p style={{ color: 'var(--dp-muted)', fontSize: 13 }}>No hay documentos registrados en esta carpeta todavía.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  <span style={{ fontSize: 12, color: 'var(--dp-muted)' }}>Documentos esperados:</span>
                  {folder.docCodes.map((code) => (
                    <code key={code} style={{ background: 'rgba(0,35,111,0.06)', padding: '2px 8px', borderRadius: 4, fontSize: 11, color: 'var(--dp-navy)' }}>{code}</code>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {folderDocs.map((d) => <DocRow key={d.id} item={d} />)}
              </div>
            )}
          </div>

          {/* Timeline */}
          {(logisticsCase.timeline ?? []).length > 0 && (
            <div className="dp-card">
              <p className="dp-overline" style={{ marginBottom: 14 }}>Trazabilidad del Expediente</p>
              <div className="dp-timeline">
                {(logisticsCase.timeline ?? []).slice(0, 10).map((ev) => (
                  <div key={ev.id} className="dp-tl-item">
                    <div className="dp-tl-dot dp-tl-dot--navy" />
                    <div className="dp-tl-body">
                      <div className="dp-tl-text" style={{ fontWeight: 600 }}>{ev.title}</div>
                      {ev.description && <div className="dp-tl-text">{ev.description}</div>}
                      <div className="dp-tl-date">
                        {ev.actorName && <span>{ev.actorName} · </span>}
                        {new Date(ev.occurredAt).toLocaleString('es-VE')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Soft locks */}
          {(logisticsCase.softLocks ?? []).filter((l) => l.status === 'active').length > 0 && (
            <div className="dp-card" style={{ border: '1px solid rgba(239,68,68,0.3)' }}>
              <p className="dp-overline" style={{ marginBottom: 10, color: 'var(--dp-error)' }}>Restricciones Activas (Soft Locks)</p>
              {(logisticsCase.softLocks ?? []).filter((l) => l.status === 'active').map((lock) => (
                <div key={lock.id} className="dp-alert dp-alert--error" style={{ marginBottom: 8 }}>
                  <span className="material-symbols-outlined">block</span>
                  <span>
                    <strong>{lock.severity?.toUpperCase() ?? 'INFO'}</strong> — {lock.reason}
                    {lock.sourceModule && <span style={{ marginLeft: 6, opacity: 0.7, fontSize: 11 }}>[{lock.sourceModule}]</span>}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Transport Tracking */}
          <TransportTrackingTimeline orderId={Number(id)} />

          {/* Canal Aduanal */}
          {logisticsCase.operationType === 'import' && <CanalStatusPanel operationId={Number(id)} />}

          {/* Cargo details */}
          <div className="dp-card">
            <p className="dp-overline" style={{ marginBottom: 14 }}>Datos de la Carga</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, fontSize: 14 }}>
              {[
                logisticsCase.portOfLoading  && { label: 'Puerto de carga',   val: logisticsCase.portOfLoading },
                logisticsCase.portOfDischarge && { label: 'Puerto descarga',  val: logisticsCase.portOfDischarge },
                logisticsCase.incoterm       && { label: 'INCOTERM',          val: logisticsCase.incoterm },
                logisticsCase.eta            && { label: 'ETA',               val: new Date(logisticsCase.eta).toLocaleDateString('es-VE') },
                logisticsCase.siduneaState   && { label: 'Estado SIDUNEA',    val: logisticsCase.siduneaState },
                ...Object.entries(logisticsCase.cargoDetails ?? {}).slice(0, 6).map(([k, v]) => ({ label: k, val: String(v) })),
              ].filter(Boolean).map(({ label, val }: any) => (
                <div key={label}>
                  <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginBottom: 2 }}>{label}</div>
                  <strong style={{ fontSize: 13 }}>{val}</strong>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
