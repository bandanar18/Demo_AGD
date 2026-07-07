import { useState } from 'react';
import { useRegisterReception } from '../wms.hooks';
import { ReceptionResult } from '../wms.api';
import { useNavigate } from 'react-router-dom';

export function WeighingStationPage() {
  const navigate = useNavigate();
  const receptionMut = useRegisterReception();

  const [form, setForm] = useState({
    importOperationId: '',
    itemReference:     '',
    grossWeight:       '',
    tareWeight:        '',
    declaredWeight:    '',
  });
  const [result, setResult] = useState<ReceptionResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.grossWeight || !form.tareWeight || !form.itemReference || !form.importOperationId) return;
    try {
      const res = await receptionMut.mutateAsync({
        importOperationId: form.importOperationId,
        grossWeightKg:     Number(form.grossWeight),
        tareWeightKg:      Number(form.tareWeight),
        declaredWeightKg:  form.declaredWeight ? Number(form.declaredWeight) : undefined,
        items: [{ itemType: 'container', itemReference: form.itemReference, quantity: 1 }],
      });
      setResult(res);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error de pesaje');
    }
  };

  if (result) {
    return (
      <div className="dp-page">
        <div className={`dp-card ${result.toleranceExceeded ? '' : ''}`} style={{
          borderLeft: `4px solid ${result.toleranceExceeded ? 'var(--dp-orange)' : 'var(--dp-success)'}`,
          textAlign: 'center',
          padding: 40,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: result.toleranceExceeded ? 'var(--dp-orange)' : 'var(--dp-success)' }}>
            {result.toleranceExceeded ? 'warning' : 'check_circle'}
          </span>
          <h2 style={{ margin: 0, color: result.toleranceExceeded ? 'var(--dp-orange)' : 'var(--dp-success)', fontSize: 20 }}>
            {result.toleranceExceeded ? 'Romana Emitida — Diferencia Alta' : 'Romana Emitida'}
          </h2>
          <h1 style={{ margin: 0, fontFamily: 'monospace', letterSpacing: 3, fontSize: 28, color: 'var(--dp-navy)' }}>
            {result.ticketNumber}
          </h1>
          <div className={`dp-alert ${result.toleranceExceeded ? 'dp-alert--warning' : 'dp-alert--success'}`} style={{ width: '100%', maxWidth: 440, marginTop: 8 }}>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: '0 0 4px' }}><b>Peso Neto:</b> {result.netWeightKg.toLocaleString()} Kg</p>
              {result.differencePct != null && (
                <p style={{ margin: '0 0 4px' }}>
                  <b>Diferencia vs Declarado:</b>{' '}
                  <span style={{ color: result.toleranceExceeded ? 'var(--dp-orange)' : 'var(--dp-success)', fontWeight: 700 }}>
                    {result.differencePct.toFixed(2)}%
                  </span>
                  {result.toleranceExceeded && ' — Supera tolerancia del 5%'}
                </p>
              )}
              <p style={{ margin: 0 }}><b>Estado:</b> {result.status === 'approved' ? 'Aprobado' : 'Marcado para revisión'}</p>
              <p style={{ margin: 0 }}><b>Ítems en inventario:</b> {result.generatedInventory.length}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button className="dp-btn dp-btn--primary" onClick={() => navigate('/dashboard/wms/inventory')} type="button">
              Ir al Inventario
            </button>
            <button className="dp-btn dp-btn--ghost" onClick={() => setResult(null)} type="button">
              Nueva Pesada
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">WMS — Báscula</span>
          <h1 className="dp-title">Estación de Romana</h1>
          <p className="dp-sub">Capture el peso del vehículo para calcular el Peso Neto y registrar recepción en patio.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-card" style={{ maxWidth: 740 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label">ID de Operación de Importación</label>
              <input
                type="text"
                required
                placeholder="Ej: 1042"
                value={form.importOperationId}
                onChange={(e) => setForm({ ...form, importOperationId: e.target.value })}
                className="dp-input"
              />
            </div>
            <div className="dp-form-group">
              <label className="dp-label">Referencia de Carga (Contenedor/Bulto)</label>
              <input
                type="text"
                required
                placeholder="Ej: HLXU1234567"
                value={form.itemReference}
                onChange={(e) => setForm({ ...form, itemReference: e.target.value.toUpperCase() })}
                className="dp-input"
              />
            </div>
          </div>

          {/* Weighing box */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 20,
            background: 'rgba(0,35,111,0.04)',
            border: '1px solid var(--dp-border)',
            borderRadius: 12,
            padding: '20px 24px',
          }}>
            <div className="dp-form-group">
              <label className="dp-label">Peso Bruto Total (Kg)</label>
              <input
                type="number"
                required
                placeholder="0.00"
                value={form.grossWeight}
                onChange={(e) => setForm({ ...form, grossWeight: e.target.value })}
                className="dp-input"
                style={{ fontSize: 22, fontWeight: 700, textAlign: 'right', color: 'var(--dp-navy)' }}
              />
            </div>
            <div className="dp-form-group">
              <label className="dp-label">Tara (Vehículo + Chasis) (Kg)</label>
              <input
                type="number"
                required
                placeholder="0.00"
                value={form.tareWeight}
                onChange={(e) => setForm({ ...form, tareWeight: e.target.value })}
                className="dp-input"
                style={{ fontSize: 22, fontWeight: 700, textAlign: 'right', color: 'var(--dp-navy)' }}
              />
            </div>
          </div>

          <div className="dp-form-group">
            <label className="dp-label">Peso Declarado (Opcional, según DUA/BL)</label>
            <input
              type="number"
              placeholder="0.00"
              value={form.declaredWeight}
              onChange={(e) => setForm({ ...form, declaredWeight: e.target.value })}
              className="dp-input"
            />
          </div>

          <button
            type="submit"
            className="dp-btn dp-btn--orange dp-btn--lg"
            disabled={receptionMut.isPending || !form.grossWeight || !form.tareWeight || !form.importOperationId}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>scale</span>
            {receptionMut.isPending ? 'Procesando…' : 'Emitir Ticket de Romana y Enviar a Patio'}
          </button>
        </form>
      </div>
    </div>
  );
}
