import { FormEvent, useState } from 'react';
import { useVehicles, useDrivers, useCreateVehicle, useCreateDriver } from '../tos.hooks';

export function TransportRegistryPage() {
  const [tab, setTab] = useState<'vehicles' | 'drivers'>('vehicles');
  const [vehicleForm, setVehicleForm] = useState({ plateNumber: '', vehicleType: 'truck', brand: '' });
  const [driverForm, setDriverForm] = useState({ fullName: '', identityDocument: '', licenseNumber: '' });
  const { data: vehicles } = useVehicles();
  const { data: drivers  } = useDrivers();
  const createVehMut = useCreateVehicle();
  const createDrvMut = useCreateDriver();

  const handleAddVehicle = async (event: FormEvent) => {
    event.preventDefault();
    if (!vehicleForm.plateNumber.trim()) return;
    await createVehMut.mutateAsync({
      plateNumber: vehicleForm.plateNumber.trim().toUpperCase(),
      vehicleType: vehicleForm.vehicleType,
      brand: vehicleForm.brand.trim() || undefined,
    });
    setVehicleForm({ plateNumber: '', vehicleType: 'truck', brand: '' });
  };

  const handleAddDriver = async (event: FormEvent) => {
    event.preventDefault();
    if (!driverForm.fullName.trim() || !driverForm.identityDocument.trim()) return;
    await createDrvMut.mutateAsync({
      fullName: driverForm.fullName.trim(),
      identityDocument: driverForm.identityDocument.trim(),
      licenseNumber: driverForm.licenseNumber.trim() || undefined,
    });
    setDriverForm({ fullName: '', identityDocument: '', licenseNumber: '' });
  };

  const TABS = [
    { key: 'vehicles', label: `Vehículos (${vehicles?.length ?? 0})`, icon: 'local_shipping' },
    { key: 'drivers',  label: `Choferes (${drivers?.length  ?? 0})`,  icon: 'person'         },
  ] as const;

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS — Transporte</span>
          <h1 className="dp-title">Mi Flota de Transporte</h1>
          <p className="dp-sub">Registra vehículos y choferes para asignar a las citas portuarias.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`dp-tab${tab === t.key ? ' dp-tab--active' : ''}`}
            onClick={() => setTab(t.key)}
            type="button"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: 'middle', marginRight: 5 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      <div className="dp-card" style={{ marginBottom: 18 }}>
        <div className="dp-card-header">
          <h2 className="dp-card-title">
            <span className="material-symbols-outlined">add_circle</span>
            {tab === 'vehicles' ? 'Registrar vehículo' : 'Registrar chofer'}
          </h2>
        </div>

        {tab === 'vehicles' ? (
          <form onSubmit={handleAddVehicle} style={{ display: 'grid', gridTemplateColumns: '1fr 180px 1fr auto', gap: 12, alignItems: 'end' }}>
            <label className="dp-form-group">
              <span className="dp-label">Placa</span>
              <input className="dp-input" value={vehicleForm.plateNumber} onChange={(e) => setVehicleForm({ ...vehicleForm, plateNumber: e.target.value })} placeholder="AB123CD" required minLength={5} />
            </label>
            <label className="dp-form-group">
              <span className="dp-label">Tipo</span>
              <select className="dp-select" value={vehicleForm.vehicleType} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleType: e.target.value })}>
                <option value="truck">Camión</option>
                <option value="chassis">Chasis</option>
                <option value="van">Van</option>
                <option value="light">Liviano</option>
              </select>
            </label>
            <label className="dp-form-group">
              <span className="dp-label">Marca</span>
              <input className="dp-input" value={vehicleForm.brand} onChange={(e) => setVehicleForm({ ...vehicleForm, brand: e.target.value })} placeholder="Volvo, Mack, Iveco..." />
            </label>
            <button className="dp-btn dp-btn--orange" type="submit" disabled={createVehMut.isPending}>
              {createVehMut.isPending ? 'Guardando...' : 'Agregar'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAddDriver} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
            <label className="dp-form-group">
              <span className="dp-label">Nombre completo</span>
              <input className="dp-input" value={driverForm.fullName} onChange={(e) => setDriverForm({ ...driverForm, fullName: e.target.value })} placeholder="Nombre del chofer" required minLength={3} />
            </label>
            <label className="dp-form-group">
              <span className="dp-label">Cédula</span>
              <input className="dp-input" value={driverForm.identityDocument} onChange={(e) => setDriverForm({ ...driverForm, identityDocument: e.target.value })} placeholder="V-12345678" required minLength={5} />
            </label>
            <label className="dp-form-group">
              <span className="dp-label">Licencia</span>
              <input className="dp-input" value={driverForm.licenseNumber} onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })} placeholder="Opcional" />
            </label>
            <button className="dp-btn dp-btn--orange" type="submit" disabled={createDrvMut.isPending}>
              {createDrvMut.isPending ? 'Guardando...' : 'Agregar'}
            </button>
          </form>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {tab === 'vehicles' && (
          vehicles?.length === 0 ? (
            <div className="dp-empty" style={{ gridColumn: '1/-1' }}>
              <span className="material-symbols-outlined">local_shipping</span>
              <h3>Sin vehículos registrados</h3>
              <p>Agrega el primer vehículo de tu flota.</p>
            </div>
          ) : vehicles?.map((v) => (
            <div key={v.id} className="dp-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <div className="dp-icon-circle dp-icon-circle--navy" style={{ flexShrink: 0 }}>
                <span className="material-symbols-outlined">local_shipping</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--dp-navy)' }}>{v.plateNumber}</div>
                <div style={{ fontSize: 13, color: 'var(--dp-muted)', marginBottom: 6 }}>{v.brand} — {v.vehicleType}</div>
                <span className={`dp-badge ${v.status === 'available' ? 'dp-badge--success' : 'dp-badge--warning'}`}>
                  {v.status}
                </span>
              </div>
            </div>
          ))
        )}

        {tab === 'drivers' && (
          drivers?.length === 0 ? (
            <div className="dp-empty" style={{ gridColumn: '1/-1' }}>
              <span className="material-symbols-outlined">person</span>
              <h3>Sin choferes registrados</h3>
              <p>Agrega el primer chofer de tu flota.</p>
            </div>
          ) : drivers?.map((d) => (
            <div key={d.id} className="dp-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <div className="dp-icon-circle dp-icon-circle--orange" style={{ flexShrink: 0 }}>
                <span className="material-symbols-outlined">person</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--dp-navy)' }}>{d.fullName}</div>
                <div style={{ fontSize: 12, color: 'var(--dp-muted)', fontFamily: 'monospace', marginBottom: 6 }}>{d.identityDocument}</div>
                <span className={`dp-badge ${d.status === 'available' ? 'dp-badge--success' : 'dp-badge--warning'}`}>
                  {d.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
