import { useState } from 'react';
import { useInvoices, useCreatePayment, useConfirmPayment, usePaymentsByInvoice } from '../billing.hooks';
import type { InvoiceReference, PaymentReference } from '../billing.api';

const PAY_STATUS_CLS: Record<string, string> = {
  pending:   'dp-badge--warning',
  confirmed: 'dp-badge--success',
  rejected:  'dp-badge--error',
};

const PAY_STATUS_LABELS: Record<string, string> = {
  pending:   'Pendiente',
  confirmed: 'Confirmado',
  rejected:  'Rechazado',
};

const INV_PAY_CLS: Record<string, string> = {
  not_paid:   'dp-badge--warning',
  in_payment: 'dp-badge--info',
  paid:       'dp-badge--success',
  partial:    'dp-badge--orange',
};

const PAYMENT_METHODS = [
  { value: 'transfer',    label: 'Transferencia Bancaria' },
  { value: 'credit_card', label: 'Tarjeta de Crédito' },
  { value: 'cash',        label: 'Efectivo' },
  { value: 'crypto',      label: 'Criptomonedas' },
  { value: 'wallet',      label: 'Billetera Digital' },
];

function PaymentRow({ payment }: { payment: PaymentReference }) {
  const confirmMut = useConfirmPayment();

  const handleConfirm = async () => {
    if (window.confirm(`¿Confirmar el pago ${payment.paymentRef}?`))
      await confirmMut.mutateAsync(payment.id);
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: 12,
      background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: 8,
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{payment.paymentRef}</strong>
          <span className={`dp-badge ${PAY_STATUS_CLS[payment.status] ?? 'dp-badge--neutral'}`}>
            {PAY_STATUS_LABELS[payment.status] ?? payment.status}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, fontSize: 11, color: 'var(--dp-muted)', flexWrap: 'wrap' }}>
          <span>{new Date(payment.paymentDate || payment.createdAt).toLocaleDateString('es-VE')}</span>
          <span>·</span>
          <span>{PAYMENT_METHODS.find((m) => m.value === payment.paymentMethod)?.label ?? payment.paymentMethod}</span>
          {payment.bankReference && (
            <><span>·</span><span style={{ fontFamily: 'monospace' }}>Ref: {payment.bankReference}</span></>
          )}
        </div>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--dp-navy)', flexShrink: 0 }}>
        {Number(payment.amount).toLocaleString('es-VE', { style: 'currency', currency: payment.currency })}
      </div>
      {payment.status === 'pending' && (
        <button className="dp-btn dp-btn--primary dp-btn--sm" onClick={handleConfirm} disabled={confirmMut.isPending} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check</span>
          Confirmar
        </button>
      )}
    </div>
  );
}

function InvoicePaymentsPanel({ invoice }: { invoice: InvoiceReference }) {
  const { data: payments = [], isLoading } = usePaymentsByInvoice(invoice.id);
  const createMut = useCreatePayment();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [amount, setAmount]   = useState('');
  const [method, setMethod]   = useState('transfer');
  const [bankRef, setBankRef] = useState('');
  const [date, setDate]       = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMut.mutateAsync({
      invoiceId: invoice.id,
      operationId: invoice.importOperationId || invoice.exportOperationId,
      amount, currency: invoice.currency,
      paymentMethod: method, bankReference: bankRef || null,
      paymentDate: date ? new Date(date).toISOString() : null,
      status: 'pending',
    });
    setIsFormOpen(false);
    setAmount(''); setBankRef(''); setDate('');
  };

  if (isLoading) return <div className="dp-loading" style={{ padding: 20 }}><div className="dp-loading-spinner" /><p>Cargando pagos…</p></div>;

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <h3 className="dp-card-title">
          <span className="material-symbols-outlined">payments</span>
          Pagos registrados
        </h3>
        {!isFormOpen && (
          <button className="dp-btn dp-btn--orange dp-btn--sm" onClick={() => setIsFormOpen(true)} type="button">
            + Registrar Pago
          </button>
        )}
      </div>

      {isFormOpen && (
        <div style={{ background: 'var(--dp-surface)', padding: 16, borderRadius: 8, border: '1px solid var(--dp-border)', marginBottom: 16 }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="dp-form-group">
                <label className="dp-label">Monto ({invoice.currency}) *</label>
                <input required type="number" step="0.01" className="dp-input" value={amount}
                  onChange={(e) => setAmount(e.target.value)} max={invoice.amountResidual} />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Método *</label>
                <select required className="dp-select" value={method} onChange={(e) => setMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="dp-form-group">
                <label className="dp-label">Referencia Bancaria</label>
                <input className="dp-input" value={bankRef} onChange={(e) => setBankRef(e.target.value)} />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Fecha de Pago</label>
                <input type="date" className="dp-input" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setIsFormOpen(false)}>Cancelar</button>
              <button type="submit" className="dp-btn dp-btn--primary dp-btn--sm" disabled={createMut.isPending}>Registrar Pago</button>
            </div>
          </form>
        </div>
      )}

      {payments.length === 0 ? (
        <div className="dp-empty" style={{ padding: '24px 0' }}>
          <span className="material-symbols-outlined">credit_card_off</span>
          <h3>Sin pagos registrados</h3>
          <p>Registra el primer pago para esta factura.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {payments.map((p) => <PaymentRow key={p.id} payment={p} />)}
        </div>
      )}
    </div>
  );
}

export function PaymentManagerPage() {
  const { data, isLoading } = useInvoices(50, 0);
  const invoices = data?.invoices || [];
  const [selectedInvId, setSelectedInvId] = useState<number | null>(null);
  const selectedInvoice = invoices.find((i) => i.id === selectedInvId);

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Módulo Financiero</span>
          <h1 className="dp-title">Control de Pagos</h1>
          <p className="dp-sub">Administra los pagos recibidos y concilia las facturas.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 440px', gap: 24, alignItems: 'start' }}>
        {/* Invoice list */}
        <div className="dp-table-wrap">
          {isLoading ? (
            <div className="dp-loading" style={{ padding: 40 }}><div className="dp-loading-spinner" /><p>Cargando facturas…</p></div>
          ) : (
            <table className="dp-table">
              <thead>
                <tr>{['Factura / Odoo ID', 'Estado Pago', 'Monto Total', 'Deuda'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setSelectedInvId(inv.id)}
                    style={{ cursor: 'pointer', background: selectedInvId === inv.id ? 'rgba(0,35,111,0.05)' : undefined }}
                  >
                    <td>
                      <div style={{ fontWeight: 700 }}>{inv.invoiceNumber || `Factura #${inv.id}`}</div>
                      <div style={{ fontSize: 11, color: 'var(--dp-muted)', fontFamily: 'monospace' }}>Odoo: {inv.odooAccountMoveId}</div>
                    </td>
                    <td><span className={`dp-badge ${INV_PAY_CLS[inv.paymentState] ?? 'dp-badge--neutral'}`}>{inv.paymentState.replace('_', ' ')}</span></td>
                    <td style={{ fontWeight: 600 }}>{Number(inv.amountTotal).toLocaleString('es-VE', { style: 'currency', currency: inv.currency })}</td>
                    <td style={{ color: Number(inv.amountResidual) > 0 ? 'var(--dp-error)' : 'var(--dp-muted)', fontWeight: Number(inv.amountResidual) > 0 ? 700 : 400 }}>
                      {Number(inv.amountResidual).toLocaleString('es-VE', { style: 'currency', currency: inv.currency })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 20 }}>
          {selectedInvoice ? (
            <>
              <div className="dp-card">
                <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 800, color: 'var(--dp-navy)' }}>
                  {selectedInvoice.invoiceNumber || `Factura #${selectedInvoice.id}`}
                </h2>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div className="dp-kpi-card dp-kpi-card--navy" style={{ flex: 1, padding: '12px 16px' }}>
                    <div className="dp-kpi-label">Total a Pagar</div>
                    <div className="dp-kpi-value" style={{ fontSize: 16 }}>
                      {Number(selectedInvoice.amountTotal).toLocaleString('es-VE', { style: 'currency', currency: selectedInvoice.currency })}
                    </div>
                  </div>
                  <div className={`dp-kpi-card ${Number(selectedInvoice.amountResidual) > 0 ? 'dp-kpi-card--error' : 'dp-kpi-card--success'}`} style={{ flex: 1, padding: '12px 16px' }}>
                    <div className="dp-kpi-label">Saldo Pendiente</div>
                    <div className={`dp-kpi-value ${Number(selectedInvoice.amountResidual) > 0 ? 'dp-kpi-value--error' : 'dp-kpi-value--success'}`} style={{ fontSize: 16 }}>
                      {Number(selectedInvoice.amountResidual).toLocaleString('es-VE', { style: 'currency', currency: selectedInvoice.currency })}
                    </div>
                  </div>
                </div>
              </div>
              <InvoicePaymentsPanel invoice={selectedInvoice} />
            </>
          ) : (
            <div className="dp-empty" style={{ minHeight: 300 }}>
              <span className="material-symbols-outlined">payments</span>
              <h3>Sin selección</h3>
              <p>Selecciona una factura de la lista para gestionar sus pagos.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
