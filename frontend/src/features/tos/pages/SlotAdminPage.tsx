import { useState } from 'react';
import { useSlotsAdmin, useCreateSlot, useToggleSlot } from '../tos.hooks';
import type { TosSlot } from '../tos.api';

const today = new Date().toISOString().split('T')[0];

function SlotRow({ slot, onToggle, loading }: { slot: TosSlot; onToggle: (id: number) => void; loading: boolean }) {
  const pct   = slot.totalCapacity > 0 ? Math.round((slot.bookedCount / slot.totalCapacity) * 100) : 0;
  const fillCls = pct >= 100 ? 'dp-progress-fill--error' : pct >= 70 ? '' : 'dp-progress-fill--success';

  return (
    <tr>
      <td>{slot.slotDate}</td>
      <td>{slot.startTime} – {slot.endTime}</td>
      <td style={{ minWidth: 140 }}>
        <div className="dp-progress-track">
          <div className={`dp-progress-fill ${fillCls}`} style={{ width: `${pct}%` }} />
        </div>
        <span style={{ fontSize: 12, color: 'var(--dp-muted)', display: 'block', marginTop: 3, textAlign: 'center' }}>
          {slot.bookedCount} / {slot.totalCapacity} ({pct}%)
        </span>
      </td>
      <td>
        <span className={`dp-badge ${slot.active ? 'dp-badge--success' : 'dp-badge--neutral'}`}>
          {slot.active ? 'Activo' : 'Desactivado'}
        </span>
      </td>
      <td>
        <button
          className={`dp-btn dp-btn--sm ${slot.active ? 'dp-btn--danger-ghost' : 'dp-btn--ghost'}`}
          onClick={() => onToggle(slot.id)}
          disabled={loading}
          type="button"
        >
          {slot.active ? 'Desactivar' : 'Activar'}
        </button>
      </td>
    </tr>
  );
}

export function SlotAdminPage() {
  const { data: slots, isLoading } = useSlotsAdmin();
  const createMut = useCreateSlot();
  const toggleMut = useToggleSlot();

  const [form, setForm] = useState({
    slotDate:      today,
    startTime:     '08:00',
    endTime:       '12:00',
    totalCapacity: 10,
  });
  const [showForm, setShowForm] = useState(false);
  const [error, setError]       = useState('');

  const totalSlots    = slots?.length ?? 0;
  const activeSlots   = slots?.filter((s) => s.active).length ?? 0;
  const totalCapacity = slots?.reduce((a, s) => a + s.totalCapacity, 0) ?? 0;
  const totalBooked   = slots?.reduce((a, s) => a + s.bookedCount, 0) ?? 0;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.startTime >= form.endTime) { setError('La hora de inicio debe ser anterior a la de fin.'); return; }
    try {
      await createMut.mutateAsync(form);
      setShowForm(false);
      setForm({ slotDate: today, startTime: '08:00', endTime: '12:00', totalCapacity: 10 });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear el cupo');
    }
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS — Administración</span>
          <h1 className="dp-title">Gestión de Cupos TOS</h1>
          <p className="dp-sub">Crea y administra los slots horarios disponibles para citas de carga/descarga.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => setShowForm((v) => !v)} type="button">
          {showForm ? 'Cancelar' : '+ Nuevo Cupo'}
        </button>
      </div>

      {/* KPIs */}
      <div className="dp-kpi-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 24 }}>
        <div className="dp-kpi-card">
          <div className="dp-kpi-label">Total Slots</div>
          <div className="dp-kpi-value">{totalSlots}</div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--success">
          <div className="dp-kpi-label">Activos</div>
          <div className="dp-kpi-value dp-kpi-value--success">{activeSlots}</div>
        </div>
        <div className="dp-kpi-card">
          <div className="dp-kpi-label">Capacidad Total</div>
          <div className="dp-kpi-value">{totalCapacity}</div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--navy">
          <div className="dp-kpi-label">Citas Agendadas</div>
          <div className="dp-kpi-value">{totalBooked}</div>
        </div>
        <div className="dp-kpi-card dp-kpi-card--orange">
          <div className="dp-kpi-label">Disponible</div>
          <div className="dp-kpi-value">{totalCapacity - totalBooked}</div>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="dp-card" style={{ marginBottom: 24 }}>
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">add_circle</span>
              Crear Nuevo Cupo Horario
            </h2>
          </div>
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              <div className="dp-form-group">
                <label className="dp-label">Fecha</label>
                <input type="date" value={form.slotDate} min={today}
                  onChange={(e) => setForm({ ...form, slotDate: e.target.value })}
                  className="dp-input" required />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Hora inicio</label>
                <input type="time" value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="dp-input" required />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Hora fin</label>
                <input type="time" value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="dp-input" required />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Capacidad (unidades)</label>
                <input type="number" min={1} max={100} value={form.totalCapacity}
                  onChange={(e) => setForm({ ...form, totalCapacity: parseInt(e.target.value, 10) || 1 })}
                  className="dp-input" required />
              </div>
            </div>
            {error && <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>{error}</span></div>}
            <div style={{ display: 'flex', gap: 12 }}>
              <button type="submit" className="dp-btn dp-btn--primary" disabled={createMut.isPending}>
                {createMut.isPending ? 'Creando…' : 'Crear Cupo'}
              </button>
              <button type="button" className="dp-btn dp-btn--ghost" onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Slots table */}
      <div className="dp-table-wrap">
        <table className="dp-table">
          <thead>
            <tr>{['Fecha', 'Horario', 'Ocupación', 'Estado', 'Acción'].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'var(--dp-muted)' }}>Cargando cupos…</td></tr>}
            {slots?.map((slot) => (
              <SlotRow
                key={slot.id}
                slot={slot}
                onToggle={(id) => toggleMut.mutate(id)}
                loading={toggleMut.isPending}
              />
            ))}
            {!isLoading && !slots?.length && (
              <tr><td colSpan={5} style={{ padding: 48, textAlign: 'center', color: 'var(--dp-muted)' }}>
                No hay cupos creados. Crea el primer cupo con el botón de arriba.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
