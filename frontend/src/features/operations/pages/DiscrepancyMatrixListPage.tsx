import { useNavigate } from 'react-router-dom';
import { useDiscrepancyMatrices } from '../operations.hooks';

const STATUS_CLS: Record<string, string> = {
  Cerrada:  'dp-badge--success',
  Validada: 'dp-badge--success',
  Abierta:  'dp-badge--warning',
  Pendiente:'dp-badge--warning',
};

export function DiscrepancyMatrixListPage() {
  const navigate = useNavigate();
  const { data: matrices, isLoading } = useDiscrepancyMatrices();

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Operaciones — SIDUNEA</span>
          <h1 className="dp-title">Conciliación Documental</h1>
          <p className="dp-sub">Matrices de discrepancias SIDUNEA-AGD por operación aduanera.</p>
          <div className="dp-divider" />
        </div>
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando conciliaciones…</p></div>
      ) : !matrices?.length ? (
        <div className="dp-empty" style={{ minHeight: 280 }}>
          <span className="material-symbols-outlined">difference</span>
          <h3>No hay matrices creadas</h3>
          <p>Las matrices de discrepancias se generan desde los expedientes de operación.</p>
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>{['N° Matriz', 'Aduana', 'Manifiesto', 'Contenedor', 'Fecha', 'Estado'].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {matrices.map((m) => (
                <tr key={m.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/dashboard/discrepancies/${m.id}`)}>
                  <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{m.matrixNumber}</td>
                  <td style={{ fontSize: 13 }}>{m.customsOffice}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{m.manifestNumber}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{m.containerId}</td>
                  <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{new Date(m.createdAt).toLocaleDateString('es-VE')}</td>
                  <td><span className={`dp-badge ${STATUS_CLS[m.status] ?? 'dp-badge--neutral'}`}>{m.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
