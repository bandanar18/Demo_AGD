import { useState } from 'react';
import { useReferences, useRegisterReference } from '../sidunea.hooks';
import { ReferenceBadge } from '../components/ReferenceBadge';

const REFERENCE_TYPES = [
  { value: 'manifest',   label: 'Manifiesto de Carga' },
  { value: 'bl',         label: 'Bill of Lading (BL)' },
  { value: 'dva',        label: 'DVA' },
  { value: 'dua',        label: 'DUA (SAD)' },
  { value: 'channel',    label: 'Canal Aduanero' },
  { value: 'assessment', label: 'Liquidación' },
  { value: 'payment',    label: 'Pago de Derechos' },
  { value: 'release',    label: 'Levante' },
  { value: 'exit_pass',  label: 'Pase de Salida' },
  { value: 'closure',    label: 'Cierre de Declaración' },
];

export function SiduneaMirrorPage() {
  const registerMut = useRegisterReference();
  const [activeOperationId, setActiveOperationId] = useState('');
  const [form, setForm] = useState({
    operationId:     '',
    operationType:   'import' as 'import' | 'export',
    referenceType:   'dua',
    referenceNumber: '',
    payloadData:     '',
  });

  const { data: references, isLoading: loadingRefs } = useReferences(activeOperationId);

  const handleQuery = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveOperationId(form.operationId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let payload: Record<string, any> = {};
      if (form.payloadData.trim()) payload = JSON.parse(form.payloadData);
      await registerMut.mutateAsync({
        operationId:     form.operationId,
        operationType:   form.operationType,
        referenceType:   form.referenceType as any,
        referenceNumber: form.referenceNumber || undefined,
        payload,
      });
      setActiveOperationId(form.operationId);
      setForm((f) => ({ ...f, referenceNumber: '', payloadData: '' }));
    } catch (err: any) {
      if (err.message?.includes('JSON')) alert('JSON inválido en Datos Adicionales');
      else alert(err.response?.data?.message || 'Error al registrar referencia');
    }
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Aduana — SIDUNEA</span>
          <h1 className="dp-title">Gobernanza SIDUNEA (Mirror)</h1>
          <p className="dp-sub">Registro de documentos aduaneros para trazabilidad de expedientes.</p>
          <div className="dp-divider" />
        </div>
        <ReferenceBadge />
      </div>

      <div className="dp-card" style={{ marginBottom: 24 }}>
        <div className="dp-card-header">
          <h2 className="dp-card-title">
            <span className="material-symbols-outlined">edit_document</span>
            Registrar Referencia Documental
          </h2>
        </div>
        <div className="dp-alert dp-alert--info" style={{ marginBottom: 20 }}>
          <span className="material-symbols-outlined">info</span>
          <span>
            Los datos ingresados son un reflejo del sistema oficial de aduanas. No tienen efecto jurídico
            (<code>is_official = false</code>).
          </span>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label">ID Expediente (Operación)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  required
                  placeholder="Ej: 1042"
                  value={form.operationId}
                  onChange={(e) => setForm({ ...form, operationId: e.target.value })}
                  className="dp-input"
                  style={{ flex: 1 }}
                />
                <button type="button" className="dp-btn dp-btn--ghost dp-btn--sm" onClick={handleQuery}>
                  Ver historial
                </button>
              </div>
            </div>
            <div className="dp-form-group">
              <label className="dp-label">Tipo de Operación</label>
              <select
                value={form.operationType}
                onChange={(e) => setForm({ ...form, operationType: e.target.value as 'import' | 'export' })}
                className="dp-select"
              >
                <option value="import">Importación</option>
                <option value="export">Exportación</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label">Tipo de Documento</label>
              <select
                value={form.referenceType}
                onChange={(e) => setForm({ ...form, referenceType: e.target.value })}
                className="dp-select"
              >
                {REFERENCE_TYPES.map((rt) => (
                  <option key={rt.value} value={rt.value}>{rt.label}</option>
                ))}
              </select>
            </div>
            <div className="dp-form-group">
              <label className="dp-label">Número de Referencia</label>
              <input
                type="text"
                placeholder="Ej: V-2023-12345"
                value={form.referenceNumber}
                onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
                className="dp-input"
              />
            </div>
          </div>

          <div className="dp-form-group">
            <label className="dp-label">Datos Adicionales (JSON opcional)</label>
            <textarea
              placeholder='{"canal": "verde", "fecha_liquidacion": "2023-10-10"}'
              value={form.payloadData}
              onChange={(e) => setForm({ ...form, payloadData: e.target.value })}
              className="dp-input"
              style={{ minHeight: 100, fontFamily: 'monospace', fontSize: 13, paddingTop: 10, resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            className="dp-btn dp-btn--primary"
            disabled={registerMut.isPending || !form.operationId}
          >
            {registerMut.isPending ? 'Guardando…' : 'Guardar Referencia Espejo'}
          </button>
        </form>
      </div>

      {activeOperationId && (
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">history</span>
              Historial — Operación #{activeOperationId}
            </h2>
          </div>
          {loadingRefs ? (
            <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando…</p></div>
          ) : references?.length === 0 ? (
            <div className="dp-empty" style={{ padding: '24px 0' }}>
              <span className="material-symbols-outlined">search_off</span>
              <h3>Sin referencias registradas</h3>
              <p>Esta operación aún no tiene referencias documentales espejo.</p>
            </div>
          ) : (
            <div className="dp-table-wrap">
              <table className="dp-table">
                <thead>
                  <tr>{['Tipo', 'Número', 'Estado', 'Registrado'].map((h) => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {references?.map((ref) => (
                    <tr key={ref.id}>
                      <td><span className="dp-badge dp-badge--navy">{ref.referenceType}</span></td>
                      <td style={{ fontWeight: 600 }}>{ref.referenceNumber ?? '—'}</td>
                      <td><span className="dp-badge dp-badge--info">{ref.statusCode}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{new Date(ref.recordedAt).toLocaleDateString('es-VE')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
