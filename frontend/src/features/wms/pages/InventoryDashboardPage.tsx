import { useState } from 'react';
import { useInventory, useRelocateInventory, useDispatchInventory, useMovements } from '../wms.hooks';
import { InventoryItem } from '../wms.api';

type Tab = 'stock' | 'dispatch' | 'movements';

const INV_STATUS: Record<string, { label: string; cls: string }> = {
  stored:     { label: 'Almacenado', cls: 'dp-badge--info' },
  dispatched: { label: 'Despachado', cls: 'dp-badge--success' },
  on_hold:    { label: 'Retenido',   cls: 'dp-badge--warning' },
  lost:       { label: 'Pérdida',    cls: 'dp-badge--error' },
};

const MOV_BADGE: Record<string, string> = {
  relocation: 'dp-badge--info',
  dispatch:   'dp-badge--success',
  reception:  'dp-badge--navy',
};

// ─── Stock tab ────────────────────────────────────────────────────────────────

function StockTab() {
  const { data: inventory, isLoading } = useInventory();
  const relocateMut = useRelocateInventory();
  const [relocating, setRelocating]   = useState<InventoryItem | null>(null);
  const [toLocation, setToLocation]   = useState('');

  const handleRelocate = async () => {
    if (!relocating || !toLocation) return;
    try {
      await relocateMut.mutateAsync({
        inventoryId: String(relocating.id),
        toLocationId: toLocation,
        reason: 'Reubicación manual',
      });
      setRelocating(null);
      setToLocation('');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al reubicar');
    }
  };

  const stored = inventory?.filter((i) => i.inventoryStatus !== 'dispatched') ?? [];

  return (
    <>
      {relocating && (
        <div className="dp-modal-overlay">
          <div className="dp-modal">
            <h3 className="dp-modal-title">Reubicar: {relocating.itemReference}</h3>
            <p className="dp-modal-sub">Ingrese el ID de la nueva ubicación destino</p>
            <input
              className="dp-input"
              type="text"
              placeholder="ID de ubicación destino"
              value={toLocation}
              onChange={(e) => setToLocation(e.target.value)}
              autoFocus
            />
            <div className="dp-modal-actions">
              <button className="dp-btn dp-btn--primary" onClick={handleRelocate} disabled={!toLocation || relocateMut.isPending}>
                {relocateMut.isPending ? 'Moviendo…' : 'Confirmar'}
              </button>
              <button className="dp-btn dp-btn--ghost" onClick={() => setRelocating(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      <div className="dp-table-wrap">
        <table className="dp-table">
          <thead>
            <tr>
              {['Referencia', 'Tipo', 'Cant.', 'Peso (Kg)', 'Ubicación', 'Estado', 'Acciones'].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>Cargando inventario…</td></tr>
            )}
            {stored.map((inv) => {
              const st = INV_STATUS[inv.inventoryStatus] ?? INV_STATUS.stored;
              return (
                <tr key={inv.id}>
                  <td style={{ fontWeight: 700 }}>{inv.itemReference ?? '—'}</td>
                  <td><span className="dp-badge dp-badge--neutral">{inv.itemType ?? '—'}</span></td>
                  <td>{inv.quantity ?? '—'}</td>
                  <td>{inv.weightKg != null ? `${inv.weightKg.toLocaleString()} Kg` : '—'}</td>
                  <td>
                    {inv.location ? (
                      <>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{inv.location.code}</div>
                        <div style={{ fontSize: 11, color: 'var(--dp-muted)' }}>{inv.location.name}</div>
                      </>
                    ) : (
                      <span style={{ color: 'var(--dp-muted)', fontSize: 12 }}>Sin ubicar</span>
                    )}
                  </td>
                  <td><span className={`dp-badge ${st.cls}`}>{st.label}</span></td>
                  <td>
                    <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setRelocating(inv)} type="button">
                      <span className="material-symbols-outlined" style={{ fontSize: 13 }}>move_location</span>
                      Reubicar
                    </button>
                  </td>
                </tr>
              );
            })}
            {!isLoading && stored.length === 0 && (
              <tr>
                <td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>
                  No hay carga almacenada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ─── Dispatch tab ─────────────────────────────────────────────────────────────

function DispatchTab() {
  const { data: inventory, isLoading } = useInventory();
  const dispatchMut = useDispatchInventory();
  const [selected, setSelected]   = useState<Set<number>>(new Set());
  const [reason, setReason]       = useState('');
  const [exportOpId, setExportOpId] = useState('');
  const [lastResult, setLastResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const stored = inventory?.filter((i) => i.inventoryStatus === 'stored') ?? [];

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === stored.length) setSelected(new Set());
    else setSelected(new Set(stored.map((i) => i.id)));
  };

  const handleDispatch = async () => {
    if (selected.size === 0) return alert('Seleccione al menos un ítem');
    if (!reason.trim()) return alert('Ingrese el motivo de despacho');
    try {
      const result = await dispatchMut.mutateAsync({
        inventoryIds: Array.from(selected).map(String),
        reason: reason.trim(),
        exportOperationId: exportOpId.trim() || undefined,
      });
      setSelected(new Set()); setReason(''); setExportOpId('');
      setLastResult({ ok: true, msg: `${result.dispatched} ítem(s) despachados correctamente.` });
    } catch (err: any) {
      setLastResult({ ok: false, msg: err.response?.data?.message || 'No se pudo despachar' });
    }
  };

  return (
    <>
      <div className="dp-card" style={{ marginBottom: 20 }}>
        <div className="dp-card-header">
          <h2 className="dp-card-title">
            <span className="material-symbols-outlined">local_shipping</span>
            Despachar Carga
          </h2>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: lastResult ? 10 : 0 }}>
          <input className="dp-input" style={{ flex: '1 1 200px' }} type="text" placeholder="ID op. exportación (opcional)"
            value={exportOpId} onChange={(e) => setExportOpId(e.target.value)} />
          <input className="dp-input" style={{ flex: '2 1 300px' }} type="text" placeholder="Motivo de despacho *"
            value={reason} onChange={(e) => setReason(e.target.value)} />
          <button
            className={`dp-btn${selected.size > 0 ? ' dp-btn--danger-ghost' : ' dp-btn--ghost'}`}
            onClick={handleDispatch}
            disabled={dispatchMut.isPending || selected.size === 0}
            type="button"
          >
            {dispatchMut.isPending ? 'Despachando…' : `Despachar (${selected.size})`}
          </button>
        </div>
        {lastResult && (
          <div className={`dp-alert ${lastResult.ok ? 'dp-alert--success' : 'dp-alert--error'}`} style={{ marginTop: 10 }}>
            <span className="material-symbols-outlined">{lastResult.ok ? 'check_circle' : 'error'}</span>
            <span>{lastResult.msg}</span>
          </div>
        )}
      </div>

      <div className="dp-table-wrap">
        <table className="dp-table">
          <thead>
            <tr>
              <th><input type="checkbox" onChange={selectAll} checked={selected.size === stored.length && stored.length > 0} /></th>
              {['Referencia', 'Tipo', 'Cant.', 'Peso', 'Ubicación'].map((h) => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>Cargando…</td></tr>}
            {stored.map((inv) => (
              <tr key={inv.id} style={{ background: selected.has(inv.id) ? 'rgba(0,35,111,0.04)' : undefined, cursor: 'pointer' }} onClick={() => toggle(inv.id)}>
                <td><input type="checkbox" checked={selected.has(inv.id)} onChange={() => toggle(inv.id)} onClick={(e) => e.stopPropagation()} /></td>
                <td style={{ fontWeight: 700 }}>{inv.itemReference ?? '—'}</td>
                <td><span className="dp-badge dp-badge--neutral">{inv.itemType ?? '—'}</span></td>
                <td>{inv.quantity ?? '—'}</td>
                <td>{inv.weightKg != null ? `${inv.weightKg.toLocaleString()} Kg` : '—'}</td>
                <td>{inv.location ? `${inv.location.code} — ${inv.location.name}` : <span style={{ color: 'var(--dp-muted)' }}>Sin ubicar</span>}</td>
              </tr>
            ))}
            {!isLoading && stored.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>No hay carga disponible para despacho.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ─── Movements tab ────────────────────────────────────────────────────────────

function MovementsTab() {
  const { data: movements, isLoading } = useMovements();

  return (
    <div className="dp-table-wrap">
      <table className="dp-table">
        <thead>
          <tr>{['ID', 'Ítem', 'Tipo Movimiento', 'Inventario', 'Motivo'].map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {isLoading && <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>Cargando movimientos…</td></tr>}
          {movements?.map((m) => (
            <tr key={m.id}>
              <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--dp-muted)' }}>#{m.id}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{m.itemReference ?? '—'}</div>
                <div style={{ fontSize: 11, color: 'var(--dp-muted)' }}>{m.itemType}</div>
              </td>
              <td>
                <span className={`dp-badge ${MOV_BADGE[m.movementType] ?? 'dp-badge--neutral'}`}>{m.movementType}</span>
              </td>
              <td style={{ fontSize: 12 }}>{m.inventoryId}</td>
              <td style={{ fontSize: 13, color: 'var(--dp-muted)' }}>{m.reason ?? '—'}</td>
            </tr>
          ))}
          {!isLoading && !movements?.length && (
            <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>Sin movimientos registrados.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'stock',     label: 'Stock en Almacén',        icon: 'inventory_2' },
  { key: 'dispatch',  label: 'Despacho',                 icon: 'local_shipping' },
  { key: 'movements', label: 'Historial de Movimientos', icon: 'history' },
];

export function InventoryDashboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('stock');

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">WMS — Almacén General</span>
          <h1 className="dp-title">Inventario de Almacén</h1>
          <p className="dp-sub">Carga bajo custodia — Patios, almacenes y despacho de mercancías.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`dp-tab${activeTab === t.key ? ' dp-tab--active' : ''}`}
            onClick={() => setActiveTab(t.key)}
            type="button"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: 'middle', marginRight: 5 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'stock'     && <StockTab />}
      {activeTab === 'dispatch'  && <DispatchTab />}
      {activeTab === 'movements' && <MovementsTab />}
    </div>
  );
}
