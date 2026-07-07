import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDiscrepancyMatrixById } from '../operations.hooks';

const SEVERITY_LEVELS: Record<number, { label: string; cls: string; color: string }> = {
  1: { label: 'Informativo', cls: 'dp-severity--1', color: 'var(--dp-success)' },
  2: { label: 'Advertencia', cls: 'dp-severity--2', color: 'var(--dp-warning)' },
  3: { label: 'Observación', cls: 'dp-severity--3', color: '#f97316' },
  4: { label: 'Crítico',     cls: 'dp-severity--4', color: 'var(--dp-error)' },
  5: { label: 'Bloqueante',  cls: 'dp-severity--5', color: '#9d4300' },
};

const STATUS_CLS: Record<string, string> = {
  Cerrada:  'dp-badge--success',
  Validada: 'dp-badge--success',
};

function InfoCard({ label, value }: { label: string; value: string | null }) {
  return (
    <div style={{ background: 'var(--dp-surface)', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 4, borderRight: '1px solid var(--dp-border)', borderBottom: '1px solid var(--dp-border)' }}>
      <span style={{ fontSize: 11, color: 'var(--dp-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--dp-text)' }}>{value || '—'}</span>
    </div>
  );
}

function DiscrepancyCalculator() {
  const [type, setType]         = React.useState<'cantidad' | 'peso'>('peso');
  const [expected, setExpected] = React.useState<number | ''>('');
  const [observed, setObserved] = React.useState<number | ''>('');

  const calc = () => {
    if (expected === '' || observed === '') return null;
    const exp = Number(expected);
    const obs = Number(observed);
    if (exp === 0) return null;
    const diffAbs = obs - exp;
    const diffPct = (diffAbs / exp) * 100;
    let sev = 1;
    if (Math.abs(diffPct) > 5) sev = 4;
    else if (Math.abs(diffPct) > 2) sev = 3;
    else if (Math.abs(diffPct) > 0) sev = 2;
    return { diffAbs, diffPct, sev };
  };
  const res = calc();

  return (
    <div className="dp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <p className="dp-overline" style={{ margin: 0 }}>Calculadora de Fórmulas de Control</p>
        <select className="dp-select" style={{ width: 'auto' }} value={type} onChange={(e) => setType(e.target.value as any)}>
          <option value="peso">Peso (kg)</option>
          <option value="cantidad">Cantidad (bultos)</option>
        </select>
      </div>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 16, flex: '1 1 280px' }}>
          <div className="dp-form-group" style={{ flex: 1 }}>
            <label className="dp-label">Esperado (SIDUNEA)</label>
            <input type="number" className="dp-input" value={expected} onChange={(e) => setExpected(e.target.value ? Number(e.target.value) : '')} />
          </div>
          <div className="dp-form-group" style={{ flex: 1 }}>
            <label className="dp-label">Observado (AGD)</label>
            <input type="number" className="dp-input" value={observed} onChange={(e) => setObserved(e.target.value ? Number(e.target.value) : '')} />
          </div>
        </div>

        {res ? (
          <div style={{ display: 'flex', gap: 12, flex: '2 1 320px', background: 'var(--dp-surface)', borderRadius: 10, padding: 16, border: '1px solid var(--dp-border)' }}>
            {[
              { label: 'Diferencia Absoluta', val: `${res.diffAbs > 0 ? '+' : ''}${res.diffAbs} ${type === 'peso' ? 'kg' : 'bultos'}`, positive: res.diffAbs > 0, negative: res.diffAbs < 0 },
              { label: 'Diferencia %',         val: `${res.diffPct > 0 ? '+' : ''}${res.diffPct.toFixed(2)}%`,                          positive: res.diffPct > 0, negative: res.diffPct < 0 },
            ].map(({ label, val, positive, negative }) => (
              <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11, color: 'var(--dp-muted)', fontWeight: 700, letterSpacing: 0.5 }}>{label.toUpperCase()}</span>
                <strong style={{ fontSize: 18, color: negative ? 'var(--dp-error)' : positive ? 'var(--dp-success)' : 'var(--dp-text)' }}>{val}</strong>
              </div>
            ))}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--dp-muted)', fontWeight: 700, letterSpacing: 0.5 }}>SEVERIDAD SUGERIDA</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: SEVERITY_LEVELS[res.sev].color, marginTop: 4 }}>
                Nivel {res.sev}: {SEVERITY_LEVELS[res.sev].label}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ flex: '2 1 320px', background: 'var(--dp-surface)', borderRadius: 10, padding: 16, border: '1px solid var(--dp-border)', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--dp-muted)' }}>Ingresa los valores para calcular la diferencia y la severidad sugerida.</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function DiscrepancyMatrixDetailPage() {
  const { id }    = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const { data: matrix, isLoading } = useDiscrepancyMatrixById(id ?? '');
  const [selectedItem, setSelectedItem] = React.useState<any | null>(null);

  if (isLoading)
    return <div className="dp-loading" style={{ padding: 60 }}><div className="dp-loading-spinner" /><p>Cargando matriz…</p></div>;
  if (!matrix)
    return <div className="dp-page"><div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Matriz no encontrada.</span></div></div>;

  return (
    <div className="dp-page" style={{ maxWidth: 1200 }}>
      <button className="dp-btn dp-btn--link" onClick={() => navigate('/dashboard/discrepancies')} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← Volver a Conciliaciones
      </button>

      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Conciliación SIDUNEA–AGD</span>
          <h1 className="dp-title">Matriz de Discrepancias</h1>
          <p className="dp-sub">
            <code style={{ fontFamily: 'monospace', color: 'var(--dp-navy)' }}>{matrix.matrixNumber}</code>
          </p>
          <div className="dp-divider" />
        </div>
        <span className={`dp-badge ${STATUS_CLS[matrix.status] ?? 'dp-badge--warning'}`} style={{ fontSize: 14, padding: '6px 16px' }}>
          {matrix.status}
        </span>
      </div>

      {/* Identificación Maestra */}
      <div className="dp-card" style={{ marginBottom: 24 }}>
        <p className="dp-overline" style={{ marginBottom: 14 }}>Identificación Maestra de la Matriz</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 0, border: '1px solid var(--dp-border)', borderRadius: 8, overflow: 'hidden' }}>
          <InfoCard label="Aduana de operación"      value={matrix.customsOffice} />
          <InfoCard label="Buque y número de viaje"  value={`${matrix.vesselName} (${matrix.voyageNumber})`} />
          <InfoCard label="Número de manifiesto"     value={matrix.manifestNumber} />
          <InfoCard label="Número de B/L"            value={matrix.blNumber} />
          <InfoCard label="Número de DUA"            value={matrix.duaNumber} />
          <InfoCard label="Consignatario"            value={matrix.consigneeName} />
          <InfoCard label="Contenedor y tipo"        value={`${matrix.containerId} [${matrix.containerType}]`} />
          <InfoCard label="Fecha de elaboración"     value={new Date(matrix.createdAt).toLocaleDateString('es-VE')} />
        </div>
      </div>

      {/* Semáforo de Discrepancias */}
      <div className="dp-card" style={{ marginBottom: 24, flexDirection: 'row', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--dp-navy)' }}>traffic</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {Object.entries(SEVERITY_LEVELS).map(([lvl, sev]) => (
            <div key={lvl} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: sev.color, display: 'inline-block' }} />
              <span style={{ color: sev.color }}>Nivel {lvl}: {sev.label}</span>
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--dp-muted)', display: 'inline-block' }} />
            <span style={{ color: 'var(--dp-muted)' }}>Incompleta</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3b82f6', display: 'inline-block' }} />
            <span style={{ color: '#3b82f6' }}>Corregida</span>
          </div>
        </div>
      </div>

      {/* Calculadora + Conciliación de Inventario */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 300 }}>
          <DiscrepancyCalculator />
        </div>
        <div className="dp-card" style={{ flex: 1, minWidth: 280 }}>
          <p className="dp-overline" style={{ marginBottom: 14 }}>Conciliación de Inventario</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            {[
              { label: 'Inventario Teórico (Documentos)',    val: '1.000 bultos',  color: 'var(--dp-text)' },
              { label: 'Inventario Físico (Recepción)',      val: '995 bultos',    color: 'var(--dp-text)' },
              { label: 'Cajas Retenidas (Daño)',             val: '5 bultos',      color: 'var(--dp-orange)' },
              { label: 'Salidas Autorizadas (Pase)',         val: '980 bultos',    color: 'var(--dp-text)' },
              { label: 'Cantidad Despachada (Gate-out)',     val: '985 bultos',    color: 'var(--dp-error)' },
            ].map(({ label, val, color }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: '1px solid var(--dp-border)' }}>
                <span style={{ color: 'var(--dp-muted)' }}>{label}</span>
                <strong style={{ color }}>{val}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trazabilidad Multietapa */}
      <div className="dp-card" style={{ marginBottom: 24 }}>
        <p className="dp-overline" style={{ marginBottom: 14 }}>Trazabilidad Multietapa (Cap. 11)</p>
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>Campo Comparado</th>
                <th>Manifiesto</th>
                <th>B/L</th>
                <th>DUA</th>
                <th>Recepción (AGD)</th>
                <th>Inventario (AGD)</th>
                <th>Pase Salida</th>
                <th>Gate-Out</th>
              </tr>
            </thead>
            <tbody>
              {(matrix.items ?? []).filter((i) => i.stageValues && Object.keys(i.stageValues).length > 0).map((item) => (
                <tr key={item.id + '_stages'}>
                  <td><strong>{item.fieldName}</strong></td>
                  <td>{item.stageValues['man'] || '—'}</td>
                  <td>{item.stageValues['bl'] || '—'}</td>
                  <td>{item.stageValues['dua'] || '—'}</td>
                  <td style={{ color: item.stageValues['reception'] !== item.stageValues['dua'] ? 'var(--dp-warning)' : 'inherit', fontWeight: item.stageValues['reception'] !== item.stageValues['dua'] ? 700 : 400 }}>
                    {item.stageValues['reception'] || '—'}
                  </td>
                  <td>{item.stageValues['inventory'] || '—'}</td>
                  <td>{item.stageValues['dispatch'] || '—'}</td>
                  <td style={{ color: item.stageValues['gate_out'] !== item.stageValues['dispatch'] ? 'var(--dp-error)' : 'inherit', fontWeight: 700 }}>
                    {item.stageValues['gate_out'] || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Matriz Consolidada de Hallazgos */}
      <div className="dp-card">
        <p className="dp-overline" style={{ marginBottom: 14 }}>Matriz Consolidada de Hallazgos (Cap. 15)</p>
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Tipo de Discrepancia</th>
                <th>Documento Origen</th>
                <th>Responsable</th>
                <th>Severidad</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(matrix.items ?? []).map((item, idx) => {
                const sev     = SEVERITY_LEVELS[item.severityLevel] ?? SEVERITY_LEVELS[1];
                const isDone  = item.resolutionStatus === 'Corregido' || item.resolutionStatus === 'Cerrado';
                return (
                  <tr key={item.id}>
                    <td style={{ color: 'var(--dp-muted)' }}>{idx + 1}</td>
                    <td><strong>{item.fieldName}</strong></td>
                    <td>{item.sourceDocument || '—'}</td>
                    <td>{item.responsibleRole || '—'}</td>
                    <td>
                      <span style={{ fontSize: 11, fontWeight: 700, color: sev.color, background: `${sev.color}15`, border: `1px solid ${sev.color}40`, padding: '3px 8px', borderRadius: 6, whiteSpace: 'nowrap' }}>
                        Nivel {item.severityLevel}: {sev.label}
                      </span>
                    </td>
                    <td>
                      <span className={`dp-badge ${isDone ? 'dp-badge--success' : 'dp-badge--neutral'}`}>{item.resolutionStatus}</span>
                    </td>
                    <td>
                      <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setSelectedItem(item)} type="button">Ver / Editar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal CTL-008-A */}
      {selectedItem && (
        <div className="dp-modal-overlay" onClick={() => setSelectedItem(null)}>
          <div className="dp-modal" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
            <div className="dp-modal-title">
              <span>Plantilla CTL-008-A: Registro Individual de Discrepancia</span>
              <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setSelectedItem(null)} type="button">✕</button>
            </div>

            <div style={{ padding: '0 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Sección 1: Datos Generales */}
              <div>
                <p className="dp-overline" style={{ margin: '16px 0 10px' }}>1. Datos Generales</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Expediente Nº:</span> <strong>{matrix.matrixNumber}</strong></div>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Documento comparado:</span> <strong>{selectedItem.sourceDocument}</strong></div>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Campo afectado:</span> <strong>{selectedItem.fieldName}</strong></div>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Regla incumplida:</span> <strong>{selectedItem.ruleBroken || 'No especificada'}</strong></div>
                </div>
              </div>

              {/* Sección 2: Análisis y Acciones */}
              <div>
                <p className="dp-overline" style={{ margin: '0 0 10px' }}>2. Análisis y Acciones</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8, fontSize: 13 }}>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Causa probable:</span> {selectedItem.probableCause || 'A la espera de investigación'}</div>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Acción inmediata:</span> {selectedItem.immediateAction || '—'}</div>
                  <div><span style={{ color: 'var(--dp-muted)' }}>Acción correctiva:</span> {selectedItem.actionRecommended || '—'}</div>
                </div>
              </div>

              {/* Sección 3: Evidencias */}
              <div>
                <p className="dp-overline" style={{ margin: '0 0 10px' }}>3. Evidencias Adjuntas</p>
                <div style={{ fontSize: 13, color: 'var(--dp-muted)' }}>
                  {selectedItem.evidenceList?.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                      {selectedItem.evidenceList.map((e: any, idx: number) => <li key={idx}>{e.name || e}</li>)}
                    </ul>
                  ) : 'Ninguna evidencia registrada.'}
                </div>
              </div>

              {/* Sección 4: Checklist de Cierre */}
              <div>
                <p className="dp-overline" style={{ margin: '0 0 10px' }}>4. Validación y Cierre (Checklist)</p>
                <div style={{ background: 'var(--dp-surface)', borderRadius: 8, padding: 14, border: '1px solid var(--dp-border)', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                  {[
                    { label: 'Identificación de la causa confirmada', checked: true },
                    { label: 'Evidencia suficiente disponible',       checked: false },
                    { label: 'Inventario actualizado (si aplica)',    checked: false },
                    { label: 'Aprobación del supervisor',            checked: true },
                  ].map(({ label, checked }) => (
                    <label key={label} style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'default' }}>
                      <input type="checkbox" checked={checked} readOnly />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Sección 5: Historial */}
              <div style={{ marginBottom: 8 }}>
                <p className="dp-overline" style={{ margin: '0 0 10px' }}>5. Historial de Auditoría</p>
                <div style={{ fontSize: 12, color: 'var(--dp-muted)', background: 'var(--dp-surface)', padding: 12, borderRadius: 8, border: '1px solid var(--dp-border)', maxHeight: 100, overflowY: 'auto' }}>
                  <p style={{ margin: '0 0 6px' }}><strong>Operador AGD</strong> cambió el estado de Pendiente a Corregido (hace 2 horas)</p>
                  <p style={{ margin: 0 }}><strong>Sistema</strong> generó la alerta de discrepancia de Bultos (hace 1 día)</p>
                </div>
              </div>
            </div>

            <div className="dp-modal-actions">
              <span style={{ fontSize: 13, color: 'var(--dp-muted)' }}>Responsable: {selectedItem.responsibleRole}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="dp-btn dp-btn--ghost" onClick={() => setSelectedItem(null)} type="button">Cancelar</button>
                <button className="dp-btn dp-btn--primary" onClick={() => alert('Solo demostración')} type="button">Guardar y Validar Cierre</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
