import { useOrderStatement } from '../billing.hooks';

const STATUS_CLS: Record<string, string> = {
  draft:  'dp-badge--neutral',
  posted: 'dp-badge--info',
  cancel: 'dp-badge--error',
};

const PAY_CLS: Record<string, string> = {
  not_paid:   'dp-badge--warning',
  in_payment: 'dp-badge--info',
  paid:       'dp-badge--success',
  partial:    'dp-badge--neutral',
};

interface Props {
  operationId: number;
}

export function BillingSummaryPanel({ operationId }: Props) {
  const { data: statement, isLoading } = useOrderStatement(operationId);

  if (isLoading)
    return <div className="dp-loading" style={{ padding: 24 }}><div className="dp-loading-spinner" /><p>Cargando estado de cuenta…</p></div>;
  if (!statement) return null;

  const { summary, invoices } = statement;
  const fmt = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: summary.currency }).format(v);

  return (
    <div className="dp-card">
      <p className="dp-overline" style={{ marginBottom: 14 }}>Estado de Cuenta</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
        <div style={{ background: 'var(--dp-surface)', borderRadius: 8, padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4, border: '1px solid var(--dp-border)' }}>
          <span style={{ fontSize: 11, color: 'var(--dp-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Facturado</span>
          <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--dp-navy)' }}>{fmt(summary.totalInvoiced)}</span>
        </div>
        <div style={{ background: 'var(--dp-surface)', borderRadius: 8, padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4, border: '1px solid var(--dp-border)' }}>
          <span style={{ fontSize: 11, color: 'var(--dp-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Comisiones</span>
          <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--dp-orange)' }}>{fmt(summary.totalCommissions)}</span>
        </div>
      </div>

      {invoices.length > 0 ? (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Estado</th>
                <th>Pago</th>
                <th>Total</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td><code style={{ fontFamily: 'monospace', fontSize: 12 }}>{inv.invoiceNumber ?? `#${inv.id}`}</code></td>
                  <td><span className={`dp-badge ${STATUS_CLS[inv.status] ?? 'dp-badge--neutral'}`}>{inv.status}</span></td>
                  <td><span className={`dp-badge ${PAY_CLS[inv.paymentState] ?? 'dp-badge--neutral'}`}>{inv.paymentState}</span></td>
                  <td>{inv.currency} {Number(inv.amountTotal).toLocaleString()}</td>
                  <td style={{ color: 'var(--dp-warning)', fontWeight: 600 }}>{inv.currency} {Number(inv.amountResidual).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="dp-empty" style={{ padding: '16px 0' }}>
          <span className="material-symbols-outlined">receipt_long</span>
          <h3>Sin facturas</h3>
          <p>No hay facturas registradas para esta operación.</p>
        </div>
      )}
    </div>
  );
}
