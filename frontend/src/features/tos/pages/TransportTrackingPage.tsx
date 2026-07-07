import { useState } from 'react';
import { useTransportOrders, useUpdateTransportOrderStatus, useVehicles, useDrivers, useAssignTransportOrder } from '../tos.hooks';
import { TransportTrackingTimeline } from '../components/TransportTrackingTimeline';
import type { TransportOrder } from '../tos.api';

function AssignUnitPanel({ order }: { order: TransportOrder }) {
  const { data: vehicles = [] } = useVehicles();
  const { data: drivers = [] } = useDrivers();
  const assignMut = useAssignTransportOrder();
  const [open, setOpen] = useState(!order.vehicleId);
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');

  const availableVehicles = vehicles.filter((v) => v.status === 'available' || v.id === order.vehicleId);
  const availableDrivers = drivers.filter((d) => d.status === 'available' || d.id === order.driverId);

  const handleAssign = async () => {
    if (!vehicleId || !driverId) return;
    await assignMut.mutateAsync({ orderId: order.id, vehicleId: Number(vehicleId), driverId: Number(driverId) });
    setOpen(false); setVehicleId(''); setDriverId('');
  };

  return (
    <div className="dp-card" style={{ gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="dp-card-title" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: 0 }}>
          <span className="material-symbols-outlined">local_shipping</span> Unidad asignada
        </span>
        {order.vehicleId && !open && (
          <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" onClick={() => setOpen(true)}>Reasignar</button>
        )}
      </div>

      {order.vehicleId && !open ? (
        <div style={{ display: 'flex', gap: 20, fontSize: 14, alignItems: 'center' }}>
          <span><span className="material-symbols-outlined" style={{ fontSize: 17, verticalAlign: '-3px', color: 'var(--dp-navy)' }}>local_shipping</span> <strong>{order.vehiclePlate}</strong></span>
          <span><span className="material-symbols-outlined" style={{ fontSize: 17, verticalAlign: '-3px', color: 'var(--dp-orange)' }}>person</span> {order.driverName}</span>
        </div>
      ) : availableVehicles.length === 0 || availableDrivers.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--dp-muted)', margin: 0 }}>
          No hay {availableVehicles.length === 0 ? 'vehículos' : 'choferes'} disponibles. Registra o libera unidades en <strong>Mi Flota</strong>.
        </p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'end' }}>
          <label className="dp-form-group">
            <span className="dp-label">Vehículo</span>
            <select className="dp-select" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {availableVehicles.map((v) => <option key={v.id} value={String(v.id)}>{v.plateNumber} ({v.vehicleType})</option>)}
            </select>
          </label>
          <label className="dp-form-group">
            <span className="dp-label">Chofer</span>
            <select className="dp-select" value={driverId} onChange={(e) => setDriverId(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {availableDrivers.map((d) => <option key={d.id} value={String(d.id)}>{d.fullName}</option>)}
            </select>
          </label>
          <button className="dp-btn dp-btn--primary" type="button" onClick={handleAssign} disabled={!vehicleId || !driverId || assignMut.isPending}>
            {assignMut.isPending ? 'Asignando…' : 'Asignar'}
          </button>
        </div>
      )}
    </div>
  );
}

const STATUS_CLS: Record<string, string> = {
  pending:    'dp-badge--neutral',
  assigned:   'dp-badge--info',
  in_transit: 'dp-badge--warning',
  arrived:    'dp-badge--success',
  delayed:    'dp-badge--error',
  completed:  'dp-badge--success',
};

const STATUS_LABELS: Record<string, string> = {
  pending:    'Pendiente',
  assigned:   'Asignado',
  in_transit: 'En Tránsito',
  arrived:    'En Destino',
  delayed:    'Retrasado',
  completed:  'Completado',
};

function OrderCard({ order, selected, onClick }: { order: TransportOrder; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'block', width: '100%', textAlign: 'left', padding: '12px 14px',
        background: '#fff', cursor: 'pointer', transition: 'border-color 0.15s',
        border: selected ? '2px solid var(--dp-navy)' : '1px solid var(--dp-border)',
        borderRadius: 10,
        boxShadow: selected ? '0 0 0 1px var(--dp-navy)' : 'none',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--dp-navy)' }}>{order.orderNumber}</span>
        <span className={`dp-badge ${STATUS_CLS[order.status] ?? 'dp-badge--neutral'}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
      </div>
      {(order.originCity || order.destinationCity) && (
        <div style={{ fontSize: 12, color: 'var(--dp-muted)', marginBottom: 2 }}>
          {order.originCity ?? '—'} → {order.destinationCity ?? '—'}
        </div>
      )}
      {order.scheduledAt && (
        <div style={{ fontSize: 11, color: 'var(--dp-muted)' }}>
          {new Date(order.scheduledAt).toLocaleDateString('es-VE')}
        </div>
      )}
    </button>
  );
}

export function TransportTrackingPage() {
  const { data: orders = [], isLoading, isError } = useTransportOrders();
  const updateStatus = useUpdateTransportOrderStatus();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusForm, setStatusForm] = useState({ status: 'in_transit', notes: '' });
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const handleUpdateStatus = async () => {
    if (!selectedId) return;
    await updateStatus.mutateAsync({
      orderId: selectedId,
      payload: {
        status: statusForm.status as any,
        notes: statusForm.notes.trim() || undefined,
      },
    });
    setStatusForm({ ...statusForm, notes: '' });
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS — Transporte</span>
          <h1 className="dp-title">Rastreo de Transporte</h1>
          <p className="dp-sub">Seguimiento GPS en tiempo real de órdenes activas.</p>
          <div className="dp-divider" />
        </div>
        <span className="dp-badge dp-badge--navy">{orders.length} orden{orders.length !== 1 ? 'es' : ''}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20, alignItems: 'start' }}>
        {/* Order list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p className="dp-overline" style={{ margin: '0 0 8px' }}>Órdenes de Transporte</p>

          {isLoading && <div className="dp-loading" style={{ padding: 20 }}><div className="dp-loading-spinner" /><p>Cargando órdenes…</p></div>}

          {isError && (
            <div className="dp-alert dp-alert--error">
              <span className="material-symbols-outlined">error</span>
              <span>Error al cargar órdenes. Verifica conexión.</span>
            </div>
          )}

          {!isLoading && !isError && orders.length === 0 && (
            <div className="dp-empty" style={{ padding: 20, minHeight: 120 }}>
              <span className="material-symbols-outlined">local_shipping</span>
              <h3>Sin órdenes asignadas</h3>
            </div>
          )}

          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              selected={order.id === selectedId}
              onClick={() => setSelectedId(order.id === selectedId ? null : order.id)}
            />
          ))}
        </div>

        {/* Tracking panel */}
        <div>
          {!selectedId ? (
            <div className="dp-empty" style={{ minHeight: 400 }}>
              <span className="material-symbols-outlined">local_shipping</span>
              <h3>Selecciona una orden</h3>
              <p>Elige una orden de la lista para ver su rastreo en tiempo real.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {selected && (
                <div className="dp-card" style={{ gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <code style={{ fontSize: 18, fontWeight: 800, color: 'var(--dp-navy)' }}>{selected.orderNumber}</code>
                    {selected.originCity && selected.destinationCity && (
                      <span style={{ fontSize: 13, color: 'var(--dp-muted)' }}>
                        {selected.originCity} → {selected.destinationCity}
                      </span>
                    )}
                    <span className={`dp-badge ${STATUS_CLS[selected.status] ?? 'dp-badge--neutral'}`} style={{ marginLeft: 'auto' }}>
                      {STATUS_LABELS[selected.status] ?? selected.status}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr auto', gap: 12, alignItems: 'end' }}>
                    <label className="dp-form-group">
                      <span className="dp-label">Nuevo estado</span>
                      <select className="dp-select" value={statusForm.status} onChange={(event) => setStatusForm({ ...statusForm, status: event.target.value })}>
                        <option value="assigned">Unidad asignada</option>
                        <option value="in_transit">En tránsito</option>
                        <option value="arrived">En destino</option>
                        <option value="delayed">Retrasado</option>
                        <option value="completed">Completado</option>
                      </select>
                    </label>
                    <label className="dp-form-group">
                      <span className="dp-label">Notas del evento</span>
                      <input className="dp-input" value={statusForm.notes} onChange={(event) => setStatusForm({ ...statusForm, notes: event.target.value })} placeholder="Ej: unidad salió de La Guaira" />
                    </label>
                    <button className="dp-btn dp-btn--orange" type="button" onClick={handleUpdateStatus} disabled={updateStatus.isPending}>
                      {updateStatus.isPending ? 'Actualizando...' : 'Registrar evento'}
                    </button>
                  </div>
                </div>
              )}
              {selected && <AssignUnitPanel order={selected} />}
              <TransportTrackingTimeline orderId={selectedId} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
