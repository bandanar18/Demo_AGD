import { useState } from 'react';
import { useVessels, useCreateVessel, useUpdateVessel, useDeleteVessel } from '../shipping.hooks';
import type { Vessel } from '../shipping.api';

const VESSEL_TYPES = [
  { value: 'container', label: 'Portacontenedores' },
  { value: 'bulk',      label: 'Granelero' },
  { value: 'tanker',    label: 'Cisterna / Tanquero' },
  { value: 'roro',      label: 'Ro-Ro' },
  { value: 'general',   label: 'Carga General' },
];

export function VesselManagerPage() {
  const { data: vessels = [], isLoading } = useVessels();
  const createMut = useCreateVessel();
  const updateMut = useUpdateVessel();
  const deleteMut = useDeleteVessel();

  const [isFormOpen, setIsFormOpen]   = useState(false);
  const [editingId, setEditingId]     = useState<number | null>(null);
  const [name, setName]               = useState('');
  const [imoNumber, setImoNumber]     = useState('');
  const [vesselType, setVesselType]   = useState('container');
  const [flagCountry, setFlagCountry] = useState('');
  const [grossTonnage, setGrossTonnage] = useState('');
  const [yearBuilt, setYearBuilt]     = useState('');
  const [operatorName, setOperatorName] = useState('');

  const openForm = (vessel?: Vessel) => {
    if (vessel) {
      setEditingId(vessel.id);
      setName(vessel.name);
      setImoNumber(vessel.imoNumber || '');
      setVesselType(vessel.vesselType);
      setFlagCountry(vessel.flagCountry || '');
      setGrossTonnage(vessel.grossTonnage ? String(vessel.grossTonnage) : '');
      setYearBuilt(vessel.yearBuilt ? String(vessel.yearBuilt) : '');
      setOperatorName(vessel.operatorName || '');
    } else {
      setEditingId(null);
      setName(''); setImoNumber(''); setVesselType('container');
      setFlagCountry(''); setGrossTonnage(''); setYearBuilt(''); setOperatorName('');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name, imoNumber: imoNumber || null, vesselType,
      flagCountry: flagCountry || null, grossTonnage: grossTonnage || null,
      yearBuilt: yearBuilt ? parseInt(yearBuilt, 10) : null,
      operatorName: operatorName || null,
    };
    if (editingId) await updateMut.mutateAsync({ id: editingId, data: payload });
    else await createMut.mutateAsync(payload);
    setIsFormOpen(false);
  };

  const handleDelete = async (id: number, vesselName: string) => {
    if (window.confirm(`¿Seguro que deseas eliminar el buque "${vesselName}"?`))
      await deleteMut.mutateAsync(id);
  };

  return (
    <div className="dp-page">
      {isFormOpen && (
        <div className="dp-modal-overlay">
          <div className="dp-modal" style={{ maxWidth: 520 }}>
            <h3 className="dp-modal-title">{editingId ? 'Editar Buque' : 'Registrar Nuevo Buque'}</h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="dp-form-group">
                  <label className="dp-label">Nombre *</label>
                  <input required className="dp-input" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="dp-form-group">
                  <label className="dp-label">Número IMO</label>
                  <input className="dp-input" value={imoNumber} onChange={(e) => setImoNumber(e.target.value)} placeholder="Ej. 9123456" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="dp-form-group">
                  <label className="dp-label">Tipo de Buque</label>
                  <select className="dp-select" value={vesselType} onChange={(e) => setVesselType(e.target.value)}>
                    {VESSEL_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="dp-form-group">
                  <label className="dp-label">Bandera (ISO-3)</label>
                  <input className="dp-input" value={flagCountry} onChange={(e) => setFlagCountry(e.target.value)} placeholder="Ej. PAN, LBR" maxLength={3} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="dp-form-group">
                  <label className="dp-label">Tonelaje Bruto (GT)</label>
                  <input type="number" className="dp-input" value={grossTonnage} onChange={(e) => setGrossTonnage(e.target.value)} />
                </div>
                <div className="dp-form-group">
                  <label className="dp-label">Año de Construcción</label>
                  <input type="number" className="dp-input" value={yearBuilt} onChange={(e) => setYearBuilt(e.target.value)} />
                </div>
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Operador / Armador</label>
                <input className="dp-input" value={operatorName} onChange={(e) => setOperatorName(e.target.value)} />
              </div>
              <div className="dp-modal-actions">
                <button type="button" className="dp-btn dp-btn--ghost" onClick={() => setIsFormOpen(false)}>Cancelar</button>
                <button type="submit" className="dp-btn dp-btn--primary" disabled={createMut.isPending || updateMut.isPending}>
                  {editingId ? 'Guardar Cambios' : 'Registrar Buque'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Shipping — Flota</span>
          <h1 className="dp-title">Gestión de Buques</h1>
          <p className="dp-sub">Administra la flota de buques de tu naviera o línea operadora.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => openForm()} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Registrar Buque
        </button>
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando buques…</p></div>
      ) : vessels.length === 0 ? (
        <div className="dp-empty" style={{ minHeight: 300 }}>
          <span className="material-symbols-outlined">directions_boat</span>
          <h3>No tienes buques registrados</h3>
          <p>Registra tu primer buque para comenzar a programar viajes.</p>
          <button className="dp-btn dp-btn--orange" onClick={() => openForm()} type="button">Registrar mi primer buque</button>
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>{['Nombre', 'IMO', 'Tipo', 'Bandera', 'Año', 'Acciones'].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {vessels.map((v) => (
                <tr key={v.id}>
                  <td style={{ fontWeight: 700 }}>{v.name}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{v.imoNumber || '—'}</td>
                  <td><span className="dp-badge dp-badge--navy">{VESSEL_TYPES.find((t) => t.value === v.vesselType)?.label || v.vesselType}</span></td>
                  <td>{v.flagCountry || '—'}</td>
                  <td>{v.yearBuilt || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => openForm(v)} type="button">Editar</button>
                      <button className="dp-btn dp-btn--danger-ghost dp-btn--sm" onClick={() => handleDelete(v.id, v.name)} type="button">Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
