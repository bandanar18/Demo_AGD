import { useState } from 'react';
import { useVoyages, useVessels, useCreateVoyage, useUpdateVoyage } from '../shipping.hooks';
import type { Voyage } from '../shipping.api';

const VOYAGE_STATUS = [
  { value: 'scheduled',  label: 'Programado',  cls: 'dp-badge--neutral' },
  { value: 'in_transit', label: 'En Tránsito', cls: 'dp-badge--info'    },
  { value: 'arrived',    label: 'Arribado',    cls: 'dp-badge--warning' },
  { value: 'completed',  label: 'Completado',  cls: 'dp-badge--success' },
  { value: 'cancelled',  label: 'Cancelado',   cls: 'dp-badge--error'   },
];

export function VoyageManagerPage() {
  const { data: voyages = [], isLoading } = useVoyages();
  const { data: vessels = [] }            = useVessels();
  const createMut = useCreateVoyage();
  const updateMut = useUpdateVoyage();

  const [isFormOpen, setIsFormOpen]         = useState(false);
  const [editingId, setEditingId]           = useState<number | null>(null);
  const [vesselId, setVesselId]             = useState<number | ''>('');
  const [voyageNumber, setVoyageNumber]     = useState('');
  const [portOfLoading, setPortOfLoading]   = useState('');
  const [portOfDischarge, setPortOfDischarge] = useState('');
  const [eta, setEta]                       = useState('');
  const [etd, setEtd]                       = useState('');
  const [status, setStatus]                 = useState('scheduled');

  const openForm = (voyage?: Voyage) => {
    if (voyage) {
      setEditingId(voyage.id);
      setVesselId(voyage.vesselId);
      setVoyageNumber(voyage.voyageNumber);
      setPortOfLoading(voyage.portOfLoading || '');
      setPortOfDischarge(voyage.portOfDischarge || '');
      setEta(voyage.eta ? new Date(voyage.eta).toISOString().slice(0, 16) : '');
      setEtd(voyage.etd ? new Date(voyage.etd).toISOString().slice(0, 16) : '');
      setStatus(voyage.status);
    } else {
      setEditingId(null);
      setVesselId(''); setVoyageNumber(''); setPortOfLoading(''); setPortOfDischarge('');
      setEta(''); setEtd(''); setStatus('scheduled');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vesselId) return alert('Debes seleccionar un buque.');
    const payload = {
      vesselId: Number(vesselId), voyageNumber,
      portOfLoading: portOfLoading || null, portOfDischarge: portOfDischarge || null,
      eta: eta ? new Date(eta).toISOString() : null,
      etd: etd ? new Date(etd).toISOString() : null,
      status,
    };
    if (editingId) await updateMut.mutateAsync({ id: editingId, data: payload });
    else await createMut.mutateAsync(payload);
    setIsFormOpen(false);
  };

  const getVesselName = (vId: number) => vessels.find((v) => v.id === vId)?.name || `Buque #${vId}`;
  const getStatus     = (st: string) => VOYAGE_STATUS.find((s) => s.value === st);

  return (
    <div className="dp-page">
      {isFormOpen && (
        <div className="dp-modal-overlay">
          <div className="dp-modal" style={{ maxWidth: 540 }}>
            <h3 className="dp-modal-title">{editingId ? 'Editar Viaje' : 'Programar Nuevo Viaje'}</h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="dp-form-group">
                  <label className="dp-label">Buque *</label>
                  <select required className="dp-select" value={vesselId} onChange={(e) => setVesselId(Number(e.target.value) || '')}>
                    <option value="">Seleccione un buque…</option>
                    {vessels.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.imoNumber || 'Sin IMO'})</option>)}
                  </select>
                </div>
                <div className="dp-form-group">
                  <label className="dp-label">Número de Viaje *</label>
                  <input required className="dp-input" value={voyageNumber} onChange={(e) => setVoyageNumber(e.target.value)} placeholder="Ej. VOY-2023-01A" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="dp-form-group">
                  <label className="dp-label">Puerto de Carga</label>
                  <input className="dp-input" value={portOfLoading} onChange={(e) => setPortOfLoading(e.target.value)} placeholder="Ej. Shanghai, CN" />
                </div>
                <div className="dp-form-group">
                  <label className="dp-label">Puerto de Descarga</label>
                  <input className="dp-input" value={portOfDischarge} onChange={(e) => setPortOfDischarge(e.target.value)} placeholder="Ej. Puerto Cabello, VE" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="dp-form-group">
                  <label className="dp-label">Fecha Est. Salida (ETD)</label>
                  <input type="datetime-local" className="dp-input" value={etd} onChange={(e) => setEtd(e.target.value)} />
                </div>
                <div className="dp-form-group">
                  <label className="dp-label">Fecha Est. Llegada (ETA)</label>
                  <input type="datetime-local" className="dp-input" value={eta} onChange={(e) => setEta(e.target.value)} />
                </div>
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Estado del Viaje</label>
                <select className="dp-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {VOYAGE_STATUS.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
                </select>
              </div>
              <div className="dp-modal-actions">
                <button type="button" className="dp-btn dp-btn--ghost" onClick={() => setIsFormOpen(false)}>Cancelar</button>
                <button type="submit" className="dp-btn dp-btn--primary" disabled={createMut.isPending || updateMut.isPending}>
                  {editingId ? 'Guardar Cambios' : 'Programar Viaje'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Shipping — Itinerarios</span>
          <h1 className="dp-title">Gestión de Viajes (Voyages)</h1>
          <p className="dp-sub">Administra los itinerarios y programación de tus buques.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => openForm()} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Programar Viaje
        </button>
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando viajes…</p></div>
      ) : voyages.length === 0 ? (
        <div className="dp-empty" style={{ minHeight: 300 }}>
          <span className="material-symbols-outlined">sailing</span>
          <h3>No tienes viajes programados</h3>
          <p>Programa el primer viaje para comenzar a gestionar tu flota.</p>
          <button className="dp-btn dp-btn--orange" onClick={() => openForm()} type="button">Programar primer viaje</button>
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>{['Nº Viaje', 'Buque', 'Ruta (POL → POD)', 'ETD', 'ETA', 'Estado', 'Acciones'].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {voyages.map((v) => {
                const st = getStatus(v.status);
                return (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{v.voyageNumber}</td>
                    <td>{getVesselName(v.vesselId)}</td>
                    <td style={{ fontSize: 12 }}>
                      {v.portOfLoading || '—'} <span style={{ color: 'var(--dp-orange)' }}>→</span> {v.portOfDischarge || '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{v.etd ? new Date(v.etd).toLocaleDateString('es-VE') : '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{v.eta ? new Date(v.eta).toLocaleDateString('es-VE') : '—'}</td>
                    <td><span className={`dp-badge ${st?.cls ?? 'dp-badge--neutral'}`}>{st?.label ?? v.status}</span></td>
                    <td><button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => openForm(v)} type="button">Editar</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
