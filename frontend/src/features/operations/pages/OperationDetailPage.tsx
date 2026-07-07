import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOperationById, useValidateDocument } from '../operations.hooks';
import { operationsApi } from '../operations.api';
import { catalogApi } from '../../catalog/catalog.api';
import { DocumentUploader } from '../components/DocumentUploader';
import type { ImportOperation, ExportOperation, DocumentChecklistItem } from '../operations.api';
import { assetUrl } from '@/lib/api/client';
import { useAuthStore } from '@/lib/auth/auth.store';
import { isFinalClientUser } from '@/lib/auth/access';

const DOC_STATUS_CLS: Record<string, string> = {
  missing:      'dp-badge--error',
  uploaded:     'dp-badge--info',
  under_review: 'dp-badge--warning',
  approved:     'dp-badge--success',
  rejected:     'dp-badge--error',
  pending:      'dp-badge--neutral',
};

const DOC_DOT_COLOR: Record<string, string> = {
  missing:      'var(--dp-error)',
  uploaded:     '#3b82f6',
  under_review: 'var(--dp-warning)',
  approved:     'var(--dp-success)',
  rejected:     'var(--dp-error)',
  pending:      'var(--dp-muted)',
};

function ChecklistRow({ item, operationId, onValidate }: {
  item: DocumentChecklistItem;
  operationId: string;
  onValidate?: (id: number, action: 'approved' | 'rejected') => void;
}) {
  const effectiveStatus = item.documentStatus ?? item.validationState;
  const canUpload = !!onValidate;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: DOC_DOT_COLOR[effectiveStatus] ?? 'var(--dp-muted)' }} />
        <div style={{ flex: 1, display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <code style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.documentTypeCode ?? '—'}</code>
          {item.mandatory && <span style={{ color: 'var(--dp-warning)', fontWeight: 700 }}>*</span>}
          {item.remarks && <span style={{ fontSize: 11, color: 'var(--dp-muted)', fontStyle: 'italic' }}>{item.remarks}</span>}
        </div>
        <span className={`dp-badge ${DOC_STATUS_CLS[effectiveStatus] ?? 'dp-badge--neutral'}`}>{effectiveStatus}</span>
        {item.attachmentUrl && (
          <a
            href={assetUrl(item.attachmentUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="dp-btn dp-btn--ghost dp-btn--sm"
            style={{ textDecoration: 'none' }}
          >
            Ver archivo
          </a>
        )}
        {onValidate && item.validationState === 'uploaded' && (
          <div style={{ display: 'flex', gap: 4 }}>
            <button onClick={() => onValidate(item.id, 'approved')} type="button"
              className="dp-btn dp-btn--sm" style={{ padding: '2px 8px', background: 'rgba(34,197,94,0.1)', color: 'var(--dp-success)', border: '1px solid rgba(34,197,94,0.3)' }}>✓</button>
            <button onClick={() => onValidate(item.id, 'rejected')} type="button"
              className="dp-btn dp-btn--sm" style={{ padding: '2px 8px', background: 'rgba(239,68,68,0.1)', color: 'var(--dp-error)', border: '1px solid rgba(239,68,68,0.3)' }}>✗</button>
          </div>
        )}
      </div>
      {canUpload && effectiveStatus !== 'approved' && (
        <DocumentUploader
          operationId={operationId}
          docId={String(item.id)}
          documentType={item.documentTypeCode ?? 'Documento'}
          currentStatus={effectiveStatus}
          attachmentName={item.attachmentName ?? undefined}
        />
      )}
    </div>
  );
}

function HsCodeSelector({ operationId, currentHsCodeId }: { operationId: string; currentHsCodeId?: number | null }) {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [assigned, setAssigned] = useState<number | null>(currentHsCodeId ?? null);

  useEffect(() => {
    if (query.length > 1) {
      catalogApi.getHsCodes(query).then(setResults).catch(console.error);
    } else {
      setResults([]);
    }
  }, [query]);

  const handleAssign = async (hsCodeId: number) => {
    try {
      await operationsApi.assignHsCode(operationId, hsCodeId);
      setAssigned(hsCodeId);
      setQuery('');
      setResults([]);
    } catch { /* ignore */ }
  };

  return (
    <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--dp-border)' }}>
      <p className="dp-overline" style={{ marginBottom: 10 }}>Clasificación Arancelaria (NANDINA / HS)</p>
      {assigned ? (
        <div className="dp-alert dp-alert--info" style={{ justifyContent: 'space-between' }}>
          <span><span className="material-symbols-outlined" style={{ fontSize: 14 }}>category</span> Partida asignada: ID {assigned}</span>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setAssigned(null)} type="button">Cambiar</button>
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          <input type="text" className="dp-input" placeholder="Buscar por código (ej. 8708) o descripción…"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          {results.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid var(--dp-border)', borderRadius: 8, maxHeight: 200, overflowY: 'auto', zIndex: 10, boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}>
              {results.map((r) => (
                <div key={r.id} style={{ padding: '10px 12px', cursor: 'pointer', borderBottom: '1px solid var(--dp-border)', fontSize: 13 }}
                  onClick={() => handleAssign(r.id)}>
                  <strong>{r.code}</strong> — {r.description}
                  <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 2 }}>{r.chapterName}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function OperationDetailPage() {
  const { id }  = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: op, isLoading } = useOperationById(id ?? '');
  const validateMut = useValidateDocument();
  const user = useAuthStore((state) => state.user);
  const isClient = isFinalClientUser(user);

  if (isLoading) return <div className="dp-page"><div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando operación…</p></div></div>;
  if (!op) return (
    <div className="dp-page">
      <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Operación no encontrada.</span></div>
    </div>
  );

  const opTyped   = op as (ImportOperation | ExportOperation) & { type?: string; checklist?: DocumentChecklistItem[] };
  const isImport  = opTyped.type === 'import' || 'portOfDischarge' in op;
  const checklist = opTyped.checklist ?? [];
  const approved  = checklist.filter((d) => d.validationState === 'approved').length;
  const pct       = checklist.length > 0 ? Math.round((approved / checklist.length) * 100) : 0;

  const handleValidate = async (docId: number, action: 'approved' | 'rejected') => {
    if (!id) return;
    await validateMut.mutateAsync({ operationId: id, docId: String(docId), payload: { action } });
  };

  return (
    <div className="dp-page">
      <button className="dp-btn dp-btn--link" onClick={() => navigate(isClient ? '/dashboard/orders' : '/dashboard/operations')} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← {isClient ? 'Mis servicios' : 'Expedientes'}
      </button>

      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">{isImport ? 'Operación de Importación' : 'Operación de Exportación'}</span>
          <h1 className="dp-title" style={{ fontFamily: 'monospace' }}>{(opTyped as any).operationNumber}</h1>
          <div className="dp-divider" />
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {!isClient && <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => navigate('/dashboard/discrepancies')} type="button">Ver Conciliaciones</button>}
          <span className="dp-badge dp-badge--info">{opTyped.status}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24, alignItems: 'start' }}>
        {/* Left: info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="dp-card">
            <p className="dp-overline" style={{ marginBottom: 14 }}>Información de la operación</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 14 }}>
              {[
                { label: 'Puerto carga',                        val: (opTyped as any).portOfLoading       ?? '—' },
                { label: isImport ? 'Puerto descarga' : 'Puerto destino', val: (opTyped as any).portOfDischarge ?? (opTyped as any).portOfDestination ?? '—' },
                ...isImport && (opTyped as any).eta ? [{ label: 'ETA', val: new Date((opTyped as any).eta).toLocaleDateString('es-VE') }] : [],
                ...!isImport && (opTyped as any).etd ? [{ label: 'ETD', val: new Date((opTyped as any).etd).toLocaleDateString('es-VE') }] : [],
                ...!isImport && (opTyped as any).bookingNumber ? [{ label: 'Booking', val: (opTyped as any).bookingNumber }] : [],
                ...(opTyped as any).siduneaState ? [{ label: 'Estado SIDUNEA', val: (opTyped as any).siduneaState }] : [],
              ].map(({ label, val }) => (
                <div key={label}>
                  <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginBottom: 2 }}>{label}</div>
                  <strong style={{ fontSize: 13 }}>{val}</strong>
                </div>
              ))}
            </div>
            {isImport && <HsCodeSelector operationId={id!} currentHsCodeId={(opTyped as ImportOperation).hsCodeId} />}
          </div>

          {Object.keys(opTyped.cargoDetails ?? {}).length > 0 && (
            <div className="dp-card">
              <p className="dp-overline" style={{ marginBottom: 14 }}>Detalles de carga</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 14 }}>
                {Object.entries(opTyped.cargoDetails).map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginBottom: 2 }}>{k}</div>
                    <strong style={{ fontSize: 13 }}>{String(v)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: checklist */}
        <div className="dp-card" style={{ position: 'sticky', top: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <p className="dp-overline" style={{ margin: 0 }}>Checklist Documental</p>
            <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--dp-navy)' }}>{pct}%</span>
          </div>
          <div className="dp-progress-track" style={{ marginBottom: 16 }}>
            <div className="dp-progress-fill" style={{ width: `${pct}%` }} />
          </div>
          {checklist.length === 0 ? (
            <div className="dp-empty" style={{ padding: '16px 0' }}>
              <span className="material-symbols-outlined">folder_open</span>
              <h3>Sin documentos</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {checklist.map((d) => (
                <ChecklistRow key={d.id} item={d} operationId={id!} onValidate={isClient ? undefined : handleValidate} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
