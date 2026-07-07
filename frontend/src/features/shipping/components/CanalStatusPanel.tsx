import React, { useState } from 'react';
import { useCanalHistory, useRegisterCanalStatus } from '../shipping.hooks';

const CANAL_DOT: Record<string, string> = {
  verde:    'var(--dp-success)',
  amarillo: 'var(--dp-warning)',
  rojo:     'var(--dp-error)',
};

const CANAL_CLS: Record<string, string> = {
  verde:    'dp-badge--success',
  amarillo: 'dp-badge--warning',
  rojo:     'dp-badge--error',
};

export function CanalStatusPanel({ operationId }: { operationId: number }) {
  const { data: history = [], isLoading } = useCanalHistory(operationId);
  const registerMut = useRegisterCanalStatus();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [canal, setCanal]           = useState('verde');
  const [statusType, setStatusType] = useState('asignacion_canal');
  const [duaNumber, setDuaNumber]   = useState('');
  const [notes, setNotes]           = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await registerMut.mutateAsync({
      operationId,
      payload: { canal, statusType, duaNumber: duaNumber || undefined, payload: { notes: notes || undefined } },
    });
    setIsFormOpen(false);
    setDuaNumber('');
    setNotes('');
  };

  const currentCanalLog = history.find((h) => h.canal);

  return (
    <div className="dp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <p className="dp-overline" style={{ margin: 0 }}>Control Aduanal (SIDUNEA)</p>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--dp-muted)' }}>Seguimiento de DUA y canal asignado</p>
        </div>
        {currentCanalLog && (
          <span className={`dp-badge ${CANAL_CLS[currentCanalLog.canal?.toLowerCase() ?? ''] ?? 'dp-badge--neutral'}`}>
            Canal {currentCanalLog.canal?.toUpperCase()}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="dp-loading" style={{ padding: 16 }}><div className="dp-loading-spinner" /><p>Cargando historial…</p></div>
      ) : history.length === 0 ? (
        <div className="dp-empty" style={{ padding: '16px 0', minHeight: 80 }}>
          <span className="material-symbols-outlined">rule_folder</span>
          <h3>Sin registros aduanales</h3>
        </div>
      ) : (
        <div className="dp-timeline" style={{ marginBottom: 16 }}>
          {history.map((log) => {
            const dotColor = log.canal ? CANAL_DOT[log.canal.toLowerCase()] ?? 'var(--dp-muted)' : 'var(--dp-muted)';
            return (
              <div key={log.id} className="dp-tl-item">
                <div style={{ width: 10, height: 10, borderRadius: '50%', marginTop: 5, flexShrink: 0, background: dotColor }} />
                <div className="dp-tl-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--dp-text)' }}>
                      {log.statusType.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="dp-tl-date">{new Date(log.occurredAt).toLocaleString('es-VE')}</span>
                  </div>
                  {log.duaNumber && (
                    <code style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--dp-navy)', display: 'block', marginBottom: 2 }}>
                      DUA: {log.duaNumber}
                    </code>
                  )}
                  {log.canal && (
                    <span className={`dp-badge dp-badge--sm ${CANAL_CLS[log.canal.toLowerCase()] ?? 'dp-badge--neutral'}`} style={{ marginBottom: 4 }}>
                      Canal {log.canal.toUpperCase()}
                    </span>
                  )}
                  {log.payload?.notes && <div className="dp-tl-text" style={{ fontStyle: 'italic' }}>{log.payload.notes}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isFormOpen ? (
        <button type="button" className="dp-btn dp-btn--ghost" onClick={() => setIsFormOpen(true)}
          style={{ width: '100%', justifyContent: 'center', borderStyle: 'dashed' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Registrar Avance Aduanal
        </button>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, background: 'var(--dp-surface)', borderRadius: 10, border: '1px solid var(--dp-border)', marginTop: 8 }}>
          <div className="dp-form-group" style={{ marginBottom: 0 }}>
            <label className="dp-label">Tipo de Registro</label>
            <select className="dp-select" value={statusType} onChange={(e) => setStatusType(e.target.value)}>
              <option value="asignacion_canal">Asignación de Canal</option>
              <option value="registro_dua">Registro DUA</option>
              <option value="inspeccion">Inspección Física</option>
              <option value="liberacion">Liberación Aduanal</option>
            </select>
          </div>

          {statusType === 'asignacion_canal' && (
            <div className="dp-form-group" style={{ marginBottom: 0 }}>
              <label className="dp-label">Canal Asignado</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['verde', 'amarillo', 'rojo'].map((c) => (
                  <button key={c} type="button"
                    className={`dp-btn dp-btn--sm`}
                    style={{
                      flex: 1, borderRadius: 6,
                      background: canal === c ? (CANAL_DOT[c] ?? 'var(--dp-border)') + '22' : 'transparent',
                      border: `1px solid ${canal === c ? (CANAL_DOT[c] ?? 'var(--dp-border)') : 'var(--dp-border)'}`,
                      color: canal === c ? (CANAL_DOT[c] ?? 'var(--dp-muted)') : 'var(--dp-muted)',
                      fontWeight: canal === c ? 700 : 400,
                    }}
                    onClick={() => setCanal(c)}>
                    {c.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="dp-form-group" style={{ marginBottom: 0 }}>
            <label className="dp-label">Número DUA (Opcional)</label>
            <input className="dp-input" value={duaNumber} onChange={(e) => setDuaNumber(e.target.value)} placeholder="Ej. DUA-2023-999" />
          </div>

          <div className="dp-form-group" style={{ marginBottom: 0 }}>
            <label className="dp-label">Notas / Observaciones</label>
            <textarea className="dp-input" style={{ minHeight: 60, paddingTop: 8, resize: 'vertical' }}
              value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setIsFormOpen(false)}>Cancelar</button>
            <button type="submit" className="dp-btn dp-btn--primary dp-btn--sm" disabled={registerMut.isPending}>
              {registerMut.isPending ? 'Guardando…' : 'Guardar Registro'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
