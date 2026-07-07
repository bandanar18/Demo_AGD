import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useCreateLocation, useDispatchInventory, useInventory, useLocations, useRegisterReception, useRelocateInventory } from '@/features/wms/wms.hooks';
import type { InventoryItem } from '@/features/wms/wms.api';

type YardTab = 'receive' | 'yard' | 'dispatch';

const tabs: Array<{ key: YardTab; label: string; icon: string }> = [
  { key: 'receive', label: 'Recepción', icon: 'move_to_inbox' },
  { key: 'yard', label: 'Acomodar patio', icon: 'view_in_ar' },
  { key: 'dispatch', label: 'Despacho', icon: 'output' },
];

function containerStatus(item: InventoryItem) {
  if (item.inventoryStatus === 'dispatched') return { label: 'Despachado', cls: 'dp-badge--success' };
  if (!item.location) return { label: 'Pendiente ubicación', cls: 'dp-badge--warning' };
  return { label: 'En patio', cls: 'dp-badge--info' };
}

function ReceivePanel() {
  const registerReception = useRegisterReception();
  const [importOperationId, setImportOperationId] = useState('');
  const [containerRef, setContainerRef] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [grossWeightKg, setGrossWeightKg] = useState('');
  const [tareWeightKg, setTareWeightKg] = useState('');
  const [declaredWeightKg, setDeclaredWeightKg] = useState('');
  const [result, setResult] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    try {
      const res = await registerReception.mutateAsync({
        importOperationId,
        grossWeightKg: Number(grossWeightKg),
        tareWeightKg: Number(tareWeightKg),
        declaredWeightKg: declaredWeightKg ? Number(declaredWeightKg) : undefined,
        items: [{ itemType: 'container', itemReference: containerRef.trim(), quantity: Number(quantity) || 1 }],
      });
      setResult(`Recibido. Ticket ${res.ticketNumber}, peso neto ${res.netWeightKg.toLocaleString()} Kg.`);
      setContainerRef('');
      setQuantity('1');
      setGrossWeightKg('');
      setTareWeightKg('');
      setDeclaredWeightKg('');
    } catch (err: any) {
      setResult(err?.response?.data?.message ?? 'No se pudo registrar la recepción.');
    }
  };

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <h2 className="dp-card-title"><span className="material-symbols-outlined">move_to_inbox</span>Recepción de contenedor</h2>
      </div>
      <form onSubmit={submit} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(160px, 1fr))', gap: 12 }}>
        <input className="dp-input" placeholder="ID operación importación *" value={importOperationId} onChange={(e) => setImportOperationId(e.target.value)} required />
        <input className="dp-input" placeholder="Contenedor / BL / referencia *" value={containerRef} onChange={(e) => setContainerRef(e.target.value)} required />
        <input className="dp-input" type="number" min="1" placeholder="Cantidad" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        <input className="dp-input" type="number" min="0" step="0.001" placeholder="Peso bruto Kg *" value={grossWeightKg} onChange={(e) => setGrossWeightKg(e.target.value)} required />
        <input className="dp-input" type="number" min="0" step="0.001" placeholder="Tara Kg *" value={tareWeightKg} onChange={(e) => setTareWeightKg(e.target.value)} required />
        <input className="dp-input" type="number" min="0" step="0.001" placeholder="Peso declarado Kg" value={declaredWeightKg} onChange={(e) => setDeclaredWeightKg(e.target.value)} />
        <button className="dp-btn dp-btn--orange" type="submit" disabled={registerReception.isPending || !importOperationId || !containerRef || !grossWeightKg || !tareWeightKg} style={{ gridColumn: '1 / -1', justifyContent: 'center' }}>
          {registerReception.isPending ? 'Registrando…' : 'Registrar recepción y generar inventario'}
        </button>
      </form>
      {result && <div className="dp-alert dp-alert--info" style={{ marginTop: 14 }}><span className="material-symbols-outlined">info</span><span>{result}</span></div>}
    </div>
  );
}

function YardPanel() {
  const { data: inventory, isLoading } = useInventory();
  const { data: locations } = useLocations();
  const relocate = useRelocateInventory();
  const createLocation = useCreateLocation();
  const [targetById, setTargetById] = useState<Record<number, string>>({});

  const containers = useMemo(
    () => (inventory ?? []).filter((item) => item.itemType === 'container' && item.inventoryStatus !== 'dispatched'),
    [inventory],
  );
  const freeLocations = (locations?.locations ?? []).filter((loc) => !loc.occupied);

  const move = async (item: InventoryItem) => {
    const toLocationId = targetById[item.id];
    if (!toLocationId) return;
    await relocate.mutateAsync({ inventoryId: String(item.id), toLocationId, reason: 'Acomodo de patio de contenedores' });
    setTargetById((prev) => ({ ...prev, [item.id]: '' }));
  };

  const quickCreateLocation = async () => {
    const zoneId = locations?.zones[0]?.id;
    if (!zoneId) return alert('No hay zonas disponibles para crear ubicaciones.');
    const code = prompt('Código de posición (Ej: YD-A-01):');
    if (!code) return;
    const name = prompt('Descripción de posición:', code);
    if (!name) return;
    await createLocation.mutateAsync({ zoneId: String(zoneId), code, name, locationType: 'yard_slot' });
  };

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <h2 className="dp-card-title"><span className="material-symbols-outlined">view_in_ar</span>Acomodar patio</h2>
        <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" onClick={quickCreateLocation}>Nueva posición</button>
      </div>
      <div className="dp-table-wrap">
        <table className="dp-table">
          <thead><tr>{['Contenedor', 'Estado', 'Ubicación actual', 'Mover a', 'Acción'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {isLoading && <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center' }}>Cargando patio…</td></tr>}
            {containers.map((item) => {
              const st = containerStatus(item);
              return (
                <tr key={item.id}>
                  <td style={{ fontWeight: 800 }}>{item.itemReference ?? `#${item.id}`}</td>
                  <td><span className={`dp-badge ${st.cls}`}>{st.label}</span></td>
                  <td>{item.location ? `${item.location.code} — ${item.location.name}` : <span style={{ color: 'var(--dp-muted)' }}>Sin ubicación</span>}</td>
                  <td>
                    <select className="dp-input" value={targetById[item.id] ?? ''} onChange={(e) => setTargetById((prev) => ({ ...prev, [item.id]: e.target.value }))}>
                      <option value="">Seleccionar posición</option>
                      {freeLocations.map((loc) => <option key={loc.id} value={loc.id}>{loc.code} — {loc.name}</option>)}
                    </select>
                  </td>
                  <td><button className="dp-btn dp-btn--primary dp-btn--sm" type="button" disabled={!targetById[item.id] || relocate.isPending} onClick={() => move(item)}>Acomodar</button></td>
                </tr>
              );
            })}
            {!isLoading && containers.length === 0 && <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: 'var(--dp-muted)' }}>No hay contenedores en patio.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DispatchPanel() {
  const { data: inventory, isLoading } = useInventory();
  const dispatch = useDispatchInventory();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [reason, setReason] = useState('Despacho de contenedor desde patio');
  const [exportOperationId, setExportOperationId] = useState('');
  const containers = (inventory ?? []).filter((item) => item.itemType === 'container' && item.inventoryStatus === 'stored');

  const toggle = (id: number) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const submit = async () => {
    if (!selected.size) return;
    await dispatch.mutateAsync({ inventoryIds: Array.from(selected).map(String), reason, exportOperationId: exportOperationId || undefined });
    setSelected(new Set());
  };

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <h2 className="dp-card-title"><span className="material-symbols-outlined">output</span>Despacho de contenedores</h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 10, marginBottom: 14 }}>
        <input className="dp-input" placeholder="ID operación exportación (opcional)" value={exportOperationId} onChange={(e) => setExportOperationId(e.target.value)} />
        <input className="dp-input" placeholder="Motivo de despacho" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button className="dp-btn dp-btn--orange" type="button" disabled={!selected.size || dispatch.isPending} onClick={submit}>{dispatch.isPending ? 'Despachando…' : `Despachar (${selected.size})`}</button>
      </div>
      <div className="dp-table-wrap">
        <table className="dp-table">
          <thead><tr><th></th><th>Contenedor</th><th>Ubicación</th><th>Peso</th></tr></thead>
          <tbody>
            {isLoading && <tr><td colSpan={4} style={{ padding: 32, textAlign: 'center' }}>Cargando contenedores…</td></tr>}
            {containers.map((item) => (
              <tr key={item.id} onClick={() => toggle(item.id)} style={{ cursor: 'pointer', background: selected.has(item.id) ? 'rgba(0,35,111,0.04)' : undefined }}>
                <td><input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} onClick={(e) => e.stopPropagation()} /></td>
                <td style={{ fontWeight: 800 }}>{item.itemReference ?? `#${item.id}`}</td>
                <td>{item.location ? `${item.location.code} — ${item.location.name}` : 'Sin ubicación'}</td>
                <td>{item.weightKg != null ? `${item.weightKg.toLocaleString()} Kg` : '—'}</td>
              </tr>
            ))}
            {!isLoading && containers.length === 0 && <tr><td colSpan={4} style={{ padding: 32, textAlign: 'center', color: 'var(--dp-muted)' }}>No hay contenedores disponibles para despacho.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ContainerYardPage() {
  const [activeTab, setActiveTab] = useState<YardTab>('yard');
  const { data: inventory } = useInventory();
  const containers = (inventory ?? []).filter((item) => item.itemType === 'container');
  const inYard = containers.filter((item) => item.inventoryStatus !== 'dispatched').length;
  const pendingLocation = containers.filter((item) => item.inventoryStatus !== 'dispatched' && !item.location).length;
  const dispatched = containers.filter((item) => item.inventoryStatus === 'dispatched').length;

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS / WMS — Patio</span>
          <h1 className="dp-title">Patio de contenedores</h1>
          <p className="dp-sub">Recepción, acomodo de posiciones y despacho de contenedores.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-kpi-grid" style={{ marginBottom: 22 }}>
        <div className="dp-kpi-card"><div className="dp-kpi-label">Contenedores en patio</div><div className="dp-kpi-value">{inYard}</div></div>
        <div className="dp-kpi-card dp-kpi-card--warning"><div className="dp-kpi-label">Sin ubicación</div><div className="dp-kpi-value">{pendingLocation}</div></div>
        <div className="dp-kpi-card dp-kpi-card--success"><div className="dp-kpi-label">Despachados</div><div className="dp-kpi-value">{dispatched}</div></div>
      </div>

      <div className="dp-tabs">
        {tabs.map((tab) => (
          <button key={tab.key} className={`dp-tab${activeTab === tab.key ? ' dp-tab--active' : ''}`} onClick={() => setActiveTab(tab.key)} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: 'middle', marginRight: 5 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'receive' && <ReceivePanel />}
      {activeTab === 'yard' && <YardPanel />}
      {activeTab === 'dispatch' && <DispatchPanel />}
    </div>
  );
}
