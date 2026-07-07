import { useState } from 'react';
import { useInvoices, useInvoicesByOperation, useOrderStatement, useCommissionRules } from '../billing.hooks';
import type { InvoiceReference } from '../billing.api';

type Tab = 'invoices' | 'by-operation' | 'commissions' | 'billable';

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  draft:  { label: 'Borrador',   cls: 'dp-badge--neutral' },
  posted: { label: 'Publicada',  cls: 'dp-badge--info' },
  cancel: { label: 'Anulada',    cls: 'dp-badge--error' },
};

const PAY_LABEL: Record<string, { label: string; cls: string }> = {
  not_paid:   { label: 'Sin pagar',  cls: 'dp-badge--warning' },
  in_payment: { label: 'En proceso', cls: 'dp-badge--info' },
  paid:       { label: 'Pagada',     cls: 'dp-badge--success' },
  partial:    { label: 'Parcial',    cls: 'dp-badge--orange' },
};

function InvoiceRow({ inv }: { inv: InvoiceReference }) {
  const st  = STATUS_LABEL[inv.status]      ?? STATUS_LABEL.draft;
  const pay = PAY_LABEL[inv.paymentState]   ?? PAY_LABEL.not_paid;
  const opId = inv.importOperationId ?? inv.exportOperationId;

  return (
    <tr>
      <td style={{ fontWeight: 600, fontSize: 13 }}>{inv.invoiceNumber ?? `#${inv.id}`}</td>
      <td>
        {opId ? (
          <span className="dp-badge dp-badge--navy">Op. {opId}</span>
        ) : '—'}
      </td>
      <td style={{ textAlign: 'right', fontWeight: 700 }}>
        {Number(inv.amountTotal).toLocaleString('es-VE', { minimumFractionDigits: 2 })} {inv.currency}
      </td>
      <td style={{ textAlign: 'right', color: 'var(--dp-warning)' }}>
        {Number(inv.amountResidual).toLocaleString('es-VE', { minimumFractionDigits: 2 })} {inv.currency}
      </td>
      <td><span className={`dp-badge ${st.cls}`}>{st.label}</span></td>
      <td><span className={`dp-badge ${pay.cls}`}>{pay.label}</span></td>
      <td style={{ fontSize: 12, color: 'var(--dp-muted)', whiteSpace: 'nowrap' }}>
        {new Date(inv.createdAt).toLocaleDateString('es-VE')}
      </td>
    </tr>
  );
}

function AllInvoicesTab() {
  const { data, isLoading } = useInvoices(50, 0);
  const invoices     = data?.invoices ?? [];
  const totalBilled  = invoices.reduce((s, i) => s + Number(i.amountTotal), 0);
  const totalPending = invoices.reduce((s, i) => s + Number(i.amountResidual), 0);
  const totalPaid    = invoices.filter((i) => i.paymentState === 'paid').length;

  return (
    <>
      <div className="dp-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 20 }}>
        <div className="dp-kpi-card dp-kpi-card--navy">
          <div className="dp-kpi-label">Total Facturado</div>
          <div className="dp-kpi-value" style={{ fontSize: 22 }}>
            ${totalBilled.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--warning">
          <div className="dp-kpi-label">Saldo Pendiente</div>
          <div className="dp-kpi-value dp-kpi-value--warning" style={{ fontSize: 22 }}>
            ${totalPending.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--success">
          <div className="dp-kpi-label">Facturas Pagadas</div>
          <div className="dp-kpi-value dp-kpi-value--success" style={{ fontSize: 22 }}>
            {totalPaid} / {invoices.length}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando facturas…</p></div>
      ) : invoices.length === 0 ? (
        <div className="dp-empty">
          <span className="material-symbols-outlined">receipt_long</span>
          <h3>Sin facturas registradas</h3>
          <p>Las facturas aparecerán aquí cuando se generen órdenes y liquidaciones.</p>
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                {['N° Factura', 'Operación', 'Monto Total', 'Saldo', 'Estado', 'Pago', 'Fecha'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => <InvoiceRow key={inv.id} inv={inv} />)}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function ByOperationTab() {
  const [opIdInput, setOpIdInput]   = useState('');
  const [activeOpId, setActiveOpId] = useState<number | null>(null);
  const { data: invoices, isLoading: loadInv } = useInvoicesByOperation(activeOpId);
  const { data: statement, isLoading: loadSt } = useOrderStatement(activeOpId);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(opIdInput, 10);
    if (!isNaN(n) && n > 0) setActiveOpId(n);
  };

  return (
    <>
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
        <input
          className="dp-input"
          type="text"
          placeholder="ID de operación (ej: 1042)"
          value={opIdInput}
          onChange={(e) => setOpIdInput(e.target.value)}
        />
        <button className="dp-btn dp-btn--primary" type="submit">Consultar Estado de Cuenta</button>
      </form>

      {activeOpId && (loadInv || loadSt) && (
        <div className="dp-loading" style={{ padding: 20 }}>
          <div className="dp-loading-spinner" />
          <p>Consultando operación #{activeOpId}…</p>
        </div>
      )}

      {statement && (
        <div style={{ marginBottom: 24 }}>
          <div className="dp-kpi-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 16 }}>
            <div className="dp-kpi-card">
              <div className="dp-kpi-label">Total Facturado</div>
              <div className="dp-kpi-value" style={{ fontSize: 22 }}>
                ${statement.summary.totalInvoiced.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {statement.summary.currency}
              </div>
            </div>
            <div className="dp-kpi-card">
              <div className="dp-kpi-label">Comisiones Aplicadas</div>
              <div className="dp-kpi-value" style={{ fontSize: 22 }}>
                ${statement.summary.totalCommissions.toLocaleString('es-VE', { minimumFractionDigits: 2 })} {statement.summary.currency}
              </div>
            </div>
          </div>

          {statement.commissions.length > 0 && (
            <>
              <p className="dp-overline" style={{ marginBottom: 8 }}>Líneas de Comisión</p>
              <div className="dp-table-wrap" style={{ marginBottom: 16 }}>
                <table className="dp-table">
                  <thead><tr>{['ID Línea', 'Base', 'Comisión', 'Estado'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>
                    {statement.commissions.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{c.id}</td>
                        <td style={{ textAlign: 'right' }}>${Number(c.baseAmount).toFixed(2)}</td>
                        <td style={{ textAlign: 'right', color: 'var(--dp-navy)' }}>${Number(c.commissionAmount).toFixed(2)}</td>
                        <td>
                          <span className={`dp-badge ${c.active ? 'dp-badge--success' : 'dp-badge--neutral'}`}>
                            {c.active ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {invoices && invoices.length > 0 && (
        <>
          <p className="dp-overline" style={{ marginBottom: 8 }}>Facturas de la Operación #{activeOpId}</p>
          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead><tr>{['N° Factura', 'Operación', 'Monto Total', 'Saldo', 'Estado', 'Pago', 'Fecha'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{invoices.map((inv) => <InvoiceRow key={inv.id} inv={inv} />)}</tbody>
            </table>
          </div>
        </>
      )}

      {activeOpId && !loadInv && invoices?.length === 0 && !statement && (
        <div className="dp-empty">
          <span className="material-symbols-outlined">search_off</span>
          <h3>Sin resultados</h3>
          <p>No se encontraron facturas para la operación #{activeOpId}.</p>
        </div>
      )}
    </>
  );
}

function CommissionsTab() {
  const { data: rules, isLoading } = useCommissionRules();

  if (isLoading) return <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando reglas…</p></div>;

  if (!rules?.length) {
    return (
      <div className="dp-empty">
        <span className="material-symbols-outlined">percent</span>
        <h3>Sin reglas configuradas</h3>
        <p>Las reglas de comisión aparecerán aquí una vez configuradas en el sistema.</p>
      </div>
    );
  }

  return (
    <div className="dp-table-wrap">
      <table className="dp-table">
        <thead><tr>{['Código', 'Nombre', 'Valor', 'Prioridad', 'Estado'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.id}>
              <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.code}</td>
              <td>{r.name}</td>
              <td style={{ textAlign: 'right', fontWeight: 700 }}>
                {r.calculationType === 'percentage'
                  ? `${Number(r.percentage ?? 0).toFixed(2)}%`
                  : r.fixedAmount
                  ? `$${Number(r.fixedAmount).toFixed(2)}`
                  : r.calculationType}
              </td>
              <td style={{ textAlign: 'center' }}>{r.priority}</td>
              <td>
                <span className={`dp-badge ${r.active ? 'dp-badge--success' : 'dp-badge--neutral'}`}>
                  {r.active ? 'Activa' : 'Inactiva'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BillableOrdersTab() {
  const MOCK_BILLABLE = [
    { id: 1045, type: 'Importación', client: 'Acme Corp',     completedAt: new Date(Date.now() - 86400000),  total: 4500.00 },
    { id: 1046, type: 'Exportación', client: 'Global Trade',  completedAt: new Date(Date.now() - 172800000), total: 3200.50 },
  ];

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)' }}>
          Órdenes Completadas Pendientes de Facturación
        </h3>
        <button className="dp-btn dp-btn--primary dp-btn--sm" type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>sync</span>
          Sincronizar con Odoo
        </button>
      </div>
      <div className="dp-table-wrap">
        <table className="dp-table">
          <thead>
            <tr>
              <th>Orden ID</th><th>Cliente</th><th>Tipo Op.</th>
              <th>Fecha Completada</th><th style={{ textAlign: 'right' }}>Monto</th>
              <th style={{ textAlign: 'center' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_BILLABLE.map((b) => (
              <tr key={b.id}>
                <td style={{ fontWeight: 700 }}>#{b.id}</td>
                <td>{b.client}</td>
                <td><span className="dp-badge dp-badge--navy">{b.type}</span></td>
                <td style={{ fontSize: 12 }}>{b.completedAt.toLocaleDateString('es-VE')}</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{b.total.toLocaleString('es-VE', { minimumFractionDigits: 2 })} USD</td>
                <td style={{ textAlign: 'center' }}>
                  <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button">Generar Factura</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'invoices',      label: 'Facturas y Pagos' },
  { id: 'billable',      label: 'Órdenes por Facturar' },
  { id: 'by-operation',  label: 'Estado de Cuenta por Op.' },
  { id: 'commissions',   label: 'Reglas de Comisión' },
];

export function FinanceDashboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('invoices');

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Módulo Financiero</span>
          <h1 className="dp-title">Finanzas y Facturación</h1>
          <p className="dp-sub">Estado de cuenta, facturas por operación y reglas de comisión del marketplace.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`dp-tab${activeTab === t.id ? ' dp-tab--active' : ''}`}
            onClick={() => setActiveTab(t.id)}
            type="button"
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        {activeTab === 'invoices'      && <AllInvoicesTab />}
        {activeTab === 'billable'      && <BillableOrdersTab />}
        {activeTab === 'by-operation'  && <ByOperationTab />}
        {activeTab === 'commissions'   && <CommissionsTab />}
      </div>
    </div>
  );
}
