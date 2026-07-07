import { useState } from 'react';
import { useScanGate } from '../tos.hooks';

export function GateControlScannerPage() {
  const [uuid, setUuid] = useState('');
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const scanMut = useScanGate();

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uuid) return;
    try {
      const res = await scanMut.mutateAsync({ uuid });
      setResult({ success: true, message: res.message });
      setUuid('');
    } catch (err: any) {
      setResult({ success: false, message: err.response?.data?.message || 'Error al procesar el pase' });
    }
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS — Control de Acceso</span>
          <h1 className="dp-title">Control de Puertas</h1>
          <p className="dp-sub">Simulador de Escáner QR de Citas TOS.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-card" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center' }}>
        {/* Camera placeholder */}
        <div style={{
          background: 'var(--dp-surface)',
          border: '2px dashed var(--dp-border)',
          borderRadius: 12,
          height: 200,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          marginBottom: 24,
          color: 'var(--dp-muted)',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--dp-navy)' }}>qr_code_scanner</span>
          <span style={{ fontSize: 14 }}>Escanear Código QR</span>
        </div>

        <div style={{ margin: '0 0 20px', fontSize: 12, color: 'var(--dp-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
          O ingresar UUID manualmente
        </div>

        <form onSubmit={handleScan} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <input
            type="text"
            placeholder="UUID del QR de la Cita"
            value={uuid}
            onChange={(e) => setUuid(e.target.value)}
            className="dp-input"
            style={{ textAlign: 'center', fontSize: 15 }}
          />
          <button
            type="submit"
            className="dp-btn dp-btn--orange dp-btn--lg"
            disabled={!uuid || scanMut.isPending}
            style={{ justifyContent: 'center' }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>login</span>
            {scanMut.isPending ? 'Verificando…' : 'Registrar Gate-In'}
          </button>
        </form>

        {result && (
          <div className={`dp-alert ${result.success ? 'dp-alert--success' : 'dp-alert--error'}`} style={{ marginTop: 24 }}>
            <span className="material-symbols-outlined">
              {result.success ? 'check_circle' : 'cancel'}
            </span>
            <div style={{ textAlign: 'left' }}>
              <strong>{result.success ? 'Acceso Permitido' : 'Acceso Denegado'}</strong>
              <p style={{ margin: '4px 0 0' }}>{result.message}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
