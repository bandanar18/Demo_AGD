import { useState } from 'react';
import { useSettlements, useSettlementById, useCreateSettlement, useUpdateSettlementStatus } from '../billing.hooks';
import type { Settlement } from '../billing.api';

const STATUS_LABELS: Record<string, string> = {
  draft:     'Borrador',
  submitted: 'Enviada',
  approved:  'Aprobada',
  paid:      'Pagada',
  cancelled: 'Cancelada',
};

const STATUS_CLS: Record<string, string> = {
  draft:     'dp-badge--neutral',
  submitted: 'dp-badge--warning',
  approved:  'dp-badge--info',
  paid:      'dp-badge--success',
  cancelled: 'dp-badge--error',
};

const STATUS_TRANSITIONS: Record<string, string[]> = {
  draft:     ['submitted', 'cancelled'],
  submitted: ['approved', 'draft', 'cancelled'],
  approved:  ['paid', 'cancelled'],
};

const LINE_TYPE_LABELS: Record<string, string> = {
  service:    'Servicio',
  commission: 'Comisión',
  adjustment: 'Ajuste',
  deduction:  'Deducción',
  tax:        'Impuesto',
};

// ─── Card de liquidación en sidebar ──────────────────────────────────────────

function SettlementCard({ settlement, selected, onClick }: {
  settlement: Settlement;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        padding: '12px 16px',
        background: selected ? 'rgba(0,35,111,0.06)' : '#fff',
        border: selected ? '1px solid var(--dp-navy)' : '1px solid var(--dp-border)',
        borderRadius: 10,
        cursor: 'pointer',
        fontFamily: 'inherit',
        transition: 'border-color 0.18s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>
          {settlement.settlementNumber}
        </span>
        <span className={`dp-badge ${STATUS_CLS[settlement.status] ?? 'dp-badge--neutral'}`}>
          {STATUS_LABELS[settlement.status] ?? settlement.status}
        </span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginBottom: 3 }}>
        {settlement.periodStart} → {settlement.periodEnd}
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--dp-text)' }}>
        Neto: <strong style={{ color: 'var(--dp-navy)' }}>{settlement.currency} {Number(settlement.totalNet).toFixed(2)}</strong>
      </div>
    </button>
  );
}

// ─── Detalle de liquidación ───────────────────────────────────────────────────

function SettlementDetail({ id }: { id: number }) {
  const { data: settlement, isLoading } = useSettlementById(id);
  const { mutate: updateStatus, isPending } = useUpdateSettlementStatus();

  if (isLoading) {
    return (
      <div className="dp-loading">
        <div className="dp-loading-spinner" />
        <p>Cargando detalle…</p>
      </div>
    );
  }
  if (!settlement) return null;

  const nextStatuses = STATUS_TRANSITIONS[settlement.status] ?? [];

  return (
    <div className="dp-card">
      {/* Header */}
      <div className="dp-card-header">
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--dp-navy)' }}>
            {settlement.settlementNumber}
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--dp-muted)' }}>
            Período: {settlement.periodStart} → {settlement.periodEnd}
          </p>
        </div>
        <span className={`dp-badge ${STATUS_CLS[settlement.status] ?? 'dp-badge--neutral'}`} style={{ fontSize: 12, padding: '4px 12px' }}>
          {STATUS_LABELS[settlement.status] ?? settlement.status}
        </span>
      </div>

      {/* KPIs */}
      <div className="dp-kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        <div className="dp-kpi-card dp-kpi-card--success">
          <div className="dp-kpi-label">Ingresos</div>
          <div className="dp-kpi-value dp-kpi-value--success" style={{ fontSize: 18 }}>
            {settlement.currency} {Number(settlement.totalRevenue).toFixed(2)}
          </div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--error">
          <div className="dp-kpi-label">Comisiones</div>
          <div className="dp-kpi-value dp-kpi-value--error" style={{ fontSize: 18 }}>
            {settlement.currency} {Number(settlement.totalCommissions).toFixed(2)}
          </div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--warning">
          <div className="dp-kpi-label">Ajustes</div>
          <div className="dp-kpi-value dp-kpi-value--warning" style={{ fontSize: 18 }}>
            {settlement.currency} {Number(settlement.totalAdjustments).toFixed(2)}
          </div>
        </div>
        <div className="dp-kpi-card">
          <div className="dp-kpi-label">Neto</div>
          <div className="dp-kpi-value" style={{ fontSize: 18 }}>
            {settlement.currency} {Number(settlement.totalNet).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Lines */}
      {settlement.lines && settlement.lines.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <p className="dp-overline" style={{ marginBottom: 10 }}>Líneas de Liquidación</p>
          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>{['Descripción', 'Tipo', 'Cantidad', 'P. Unitario', 'Total'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {settlement.lines.map((line) => (
                  <tr key={line.id}>
                    <td>{line.description}</td>
                    <td><span className="dp-badge dp-badge--navy">{LINE_TYPE_LABELS[line.lineType] ?? line.lineType}</span></td>
                    <td style={{ textAlign: 'right' }}>{Number(line.quantity).toFixed(2)}</td>
                    <td style={{ textAlign: 'right' }}>{Number(line.unitPrice).toFixed(2)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{Number(line.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {settlement.notes && (
        <div className="dp-alert dp-alert--info" style={{ marginBottom: 16 }}>
          <span className="material-symbols-outlined">info</span>
          <span><strong>Notas:</strong> {settlement.notes}</span>
        </div>
      )}

      {/* Transitions */}
      {nextStatuses.length > 0 && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--dp-muted)', alignSelf: 'center' }}>Cambiar estado:</span>
          {nextStatuses.map((st) => (
            <button
              key={st}
              className={`dp-btn dp-btn--sm ${STATUS_CLS[st]?.includes('success') ? 'dp-btn--primary' : STATUS_CLS[st]?.includes('error') ? 'dp-btn--danger-ghost' : 'dp-btn--ghost'}`}
              disabled={isPending}
              onClick={() => updateStatus({ id, status: st })}
              type="button"
            >
              → {STATUS_LABELS[st] ?? st}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Formulario de creación ───────────────────────────────────────────────────

function CreateSettlementForm({ onClose, onCreated }: { onClose: () => void; onCreated: (id: number) => void }) {
  const { mutate: create, isPending } = useCreateSettlement();
  const [form, setForm] = useState({ providerId: '', periodStart: '', periodEnd: '', currency: 'USD', notes: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.providerId || !form.periodStart || !form.periodEnd) return;
    create(
      { providerId: parseInt(form.providerId, 10), periodStart: form.periodStart, periodEnd: form.periodEnd, currency: form.currency, notes: form.notes || undefined },
      { onSuccess: (data) => onCreated(data.id) },
    );
  };

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <h2 className="dp-card-title">
          <span className="material-symbols-outlined">add_circle</span>
          Nueva Liquidación
        </h2>
        <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={onClose} type="button">✕ Cerrar</button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="dp-form-group">
          <label className="dp-label">ID del Proveedor</label>
          <input className="dp-input" type="number" placeholder="Ej: 6" value={form.providerId}
            onChange={(e) => setForm((f) => ({ ...f, providerId: e.target.value }))} required />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="dp-form-group">
            <label className="dp-label">Inicio del período</label>
            <input className="dp-input" type="date" value={form.periodStart}
              onChange={(e) => setForm((f) => ({ ...f, periodStart: e.target.value }))} required />
          </div>
          <div className="dp-form-group">
            <label className="dp-label">Fin del período</label>
            <input className="dp-input" type="date" value={form.periodEnd}
              onChange={(e) => setForm((f) => ({ ...f, periodEnd: e.target.value }))} required />
          </div>
        </div>
        <div className="dp-form-group">
          <label className="dp-label">Moneda</label>
          <select className="dp-select" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}>
            <option value="USD">USD</option>
            <option value="VES">VES</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
        <div className="dp-form-group">
          <label className="dp-label">Notas (opcional)</label>
          <textarea className="dp-input" style={{ minHeight: 80, paddingTop: 10, resize: 'vertical' }}
            value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Observaciones sobre esta liquidación…" />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="dp-btn dp-btn--ghost" type="button" onClick={onClose}>Cancelar</button>
          <button className="dp-btn dp-btn--orange" type="submit" disabled={isPending}>
            {isPending ? 'Creando…' : 'Crear Liquidación'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────

export function SettlementsPage() {
  const { data, isLoading } = useSettlements({ limit: 50 });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showForm, setShowForm]     = useState(false);

  const settlements = data?.settlements ?? [];

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Módulo Financiero</span>
          <h1 className="dp-title">Liquidaciones</h1>
          <p className="dp-sub">Reconciliación periódica de cargos y comisiones por proveedor.</p>
          <div className="dp-divider" />
        </div>
        <button
          className="dp-btn dp-btn--orange"
          onClick={() => { setShowForm(true); setSelectedId(null); }}
          type="button"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Nueva Liquidación
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20, alignItems: 'start' }}>
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {isLoading && (
            <div className="dp-loading" style={{ padding: 20 }}>
              <div className="dp-loading-spinner" />
              <p>Cargando…</p>
            </div>
          )}
          {!isLoading && settlements.length === 0 && (
            <div className="dp-empty" style={{ padding: 20 }}>
              <span className="material-symbols-outlined">receipt_long</span>
              <h3>Sin liquidaciones</h3>
              <p>Crea la primera liquidación.</p>
            </div>
          )}
          {settlements.map((s) => (
            <SettlementCard
              key={s.id}
              settlement={s}
              selected={s.id === selectedId}
              onClick={() => { setSelectedId(s.id); setShowForm(false); }}
            />
          ))}
        </div>

        {/* Main panel */}
        <div>
          {showForm && (
            <CreateSettlementForm
              onClose={() => setShowForm(false)}
              onCreated={(id) => { setShowForm(false); setSelectedId(id); }}
            />
          )}
          {!showForm && selectedId && <SettlementDetail id={selectedId} />}
          {!showForm && !selectedId && (
            <div className="dp-empty" style={{ minHeight: 400, justifyContent: 'center' }}>
              <span className="material-symbols-outlined">receipt_long</span>
              <h3>Sin selección</h3>
              <p>Selecciona una liquidación del panel izquierdo o crea una nueva.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
