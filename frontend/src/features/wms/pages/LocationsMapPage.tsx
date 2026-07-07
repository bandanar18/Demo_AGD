import { useState } from 'react';
import { useLocations, useCreateLocation } from '../wms.hooks';
import { AgdZone } from '../wms.api';

export function LocationsMapPage() {
  const { data, isLoading } = useLocations();
  const createLocMut = useCreateLocation();
  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(null);

  const zones     = data?.zones ?? [];
  const locations = data?.locations ?? [];
  const zoneMap   = Object.fromEntries(zones.map((z) => [z.id, z]));
  const filtered  = selectedZoneId ? locations.filter((l) => l.zoneId === selectedZoneId) : locations;

  const handleAddLocation = async () => {
    if (zones.length === 0) { alert('No hay zonas disponibles. Contacte al administrador.'); return; }
    const zoneId = zones[0].id.toString();
    const code   = prompt('Código de ubicación (Ej: P1-B1):');
    if (!code) return;
    const name = prompt('Nombre descriptivo:');
    if (!name) return;
    await createLocMut.mutateAsync({ zoneId, code, name, locationType: 'block' });
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">WMS — Almacén General</span>
          <h1 className="dp-title">Mapa del Almacén</h1>
          <p className="dp-sub">Configuración de Patios, Bloques y Racks.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={handleAddLocation} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add_location</span>
          Nueva Ubicación
        </button>
      </div>

      {zones.length > 0 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          <button
            className={`dp-btn dp-btn--sm${selectedZoneId === null ? ' dp-btn--primary' : ' dp-btn--ghost'}`}
            onClick={() => setSelectedZoneId(null)}
            type="button"
          >
            Todas
          </button>
          {zones.map((z: AgdZone) => (
            <button
              key={z.id}
              className={`dp-btn dp-btn--sm${selectedZoneId === z.id ? ' dp-btn--primary' : ' dp-btn--ghost'}`}
              onClick={() => setSelectedZoneId(z.id)}
              type="button"
            >
              {z.name}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando ubicaciones…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="dp-empty">
          <span className="material-symbols-outlined">add_location</span>
          <h3>Sin ubicaciones registradas</h3>
          <p>Crea la primera ubicación con el botón de arriba.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {filtered.map((loc) => {
            const zone = zoneMap[loc.zoneId];
            return (
              <div
                key={loc.id}
                className="dp-card"
                style={{ borderLeft: `4px solid ${loc.occupied ? 'var(--dp-error)' : 'var(--dp-success)'}` }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="dp-badge dp-badge--navy">{zone?.name ?? `Zona ${loc.zoneId}`}</span>
                  <span className={`dp-badge ${loc.occupied ? 'dp-badge--error' : 'dp-badge--success'}`}>
                    {loc.occupied ? 'Ocupada' : 'Libre'}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 800, color: 'var(--dp-navy)' }}>
                  {loc.code}
                </h3>
                <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--dp-muted)' }}>
                  {loc.name} ({loc.locationType})
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
