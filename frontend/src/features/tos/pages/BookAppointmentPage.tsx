import { useState } from 'react';
import { useVehicles, useDrivers, useSlots, useBookAppointment, useBookableOperations } from '../tos.hooks';
import { useNavigate } from 'react-router-dom';

const STEPS = ['Transporte', 'Cupos (Slots)', 'Confirmar'];

export function BookAppointmentPage() {
  const navigate = useNavigate();
  const { data: vehicles } = useVehicles();
  const { data: drivers  } = useDrivers();
  const { data: slots    } = useSlots();
  const { data: bookable } = useBookableOperations();
  const bookMut = useBookAppointment();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    operationId:   '',
    operationType: 'import' as 'import' | 'export',
    vehicleId:     '',
    driverId:      '',
    slotId:        '',
  });

  const handleSubmit = async () => {
    if (!form.vehicleId || !form.driverId || !form.slotId) return;
    await bookMut.mutateAsync(form);
    navigate('/dashboard/tos/appointments');
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS — Reservas</span>
          <h1 className="dp-title">Reservar Cita</h1>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--ghost" onClick={() => navigate(-1)} type="button">
          ← Volver
        </button>
      </div>

      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 28, alignItems: 'center' }}>
        {STEPS.map((label, i) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 700, flexShrink: 0,
              background: step > i + 1 ? 'var(--dp-success)' : step === i + 1 ? 'var(--dp-navy)' : 'var(--dp-border)',
              color: step >= i + 1 ? '#fff' : 'var(--dp-muted)',
            }}>
              {step > i + 1 ? <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check</span> : i + 1}
            </div>
            <span style={{ fontSize: 13, fontWeight: step === i + 1 ? 700 : 400, color: step === i + 1 ? 'var(--dp-navy)' : 'var(--dp-muted)' }}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div style={{ width: 32, height: 2, background: 'var(--dp-border)', borderRadius: 1 }} />}
          </div>
        ))}
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">local_shipping</span>
              Expediente y Transporte
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label">Operación / Expediente</label>
              {bookable === undefined ? (
                <span style={{ fontSize: 13, color: 'var(--dp-muted)' }}>Cargando operaciones…</span>
              ) : bookable.length === 0 ? (
                <div className="dp-alert dp-alert--info" style={{ marginTop: 4 }}>
                  <span className="material-symbols-outlined">info</span>
                  <span>Aún no tienes órdenes de transporte con expediente asignado. Se generan cuando un cliente acepta la cotización de tu servicio de transporte.</span>
                </div>
              ) : (
                <select
                  className="dp-select"
                  value={form.operationId ? `${form.operationType}:${form.operationId}` : ''}
                  onChange={(e) => {
                    const op = bookable.find((b) => `${b.operationType}:${b.operationId}` === e.target.value);
                    setForm({ ...form, operationId: op ? String(op.operationId) : '', operationType: op?.operationType ?? 'import' });
                  }}
                >
                  <option value="">-- Seleccionar operación --</option>
                  {bookable.map((b) => (
                    <option key={`${b.operationType}:${b.operationId}`} value={`${b.operationType}:${b.operationId}`}>
                      {b.transportOrderNumber} · {b.referenceNumber ?? `Op. ${b.operationId}`}{b.route ? ` · ${b.route}` : ''} ({b.operationType === 'import' ? 'Imp' : 'Exp'})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="dp-form-group">
              <label className="dp-label">Vehículo</label>
              <select value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })} className="dp-select">
                <option value="">-- Seleccionar --</option>
                {vehicles?.filter((v) => v.status === 'available').map((v) => (
                  <option key={v.id} value={String(v.id)}>{v.plateNumber} ({v.vehicleType})</option>
                ))}
              </select>
            </div>
            <div className="dp-form-group">
              <label className="dp-label">Chofer</label>
              <select value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })} className="dp-select">
                <option value="">-- Seleccionar --</option>
                {drivers?.filter((d) => d.status === 'available').map((d) => (
                  <option key={d.id} value={String(d.id)}>{d.fullName}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="dp-btn dp-btn--primary" onClick={() => setStep(2)} type="button"
                disabled={!form.vehicleId || !form.driverId || !form.operationId}>
                Siguiente →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">calendar_month</span>
              Selecciona un Slot Horario
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            {slots?.map((slot) => {
              const isFull     = slot.bookedCount >= slot.totalCapacity;
              const isSelected = form.slotId === String(slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={isFull}
                  onClick={() => setForm({ ...form, slotId: String(slot.id) })}
                  style={{
                    padding: '16px', border: `2px solid ${isSelected ? 'var(--dp-navy)' : 'var(--dp-border)'}`,
                    borderRadius: 10, background: isSelected ? 'rgba(0,35,111,0.06)' : '#fff',
                    cursor: isFull ? 'not-allowed' : 'pointer', opacity: isFull ? 0.5 : 1,
                    textAlign: 'left', fontFamily: 'inherit', position: 'relative',
                  }}
                >
                  {isFull && (
                    <span className="dp-badge dp-badge--error" style={{ position: 'absolute', top: 8, right: 8 }}>Agotado</span>
                  )}
                  <div style={{ fontSize: 12, color: 'var(--dp-muted)', marginBottom: 4 }}>{slot.slotDate}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--dp-navy)', marginBottom: 4 }}>
                    {slot.startTime} – {slot.endTime}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--dp-muted)' }}>
                    {slot.bookedCount} / {slot.totalCapacity} Reservados
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button className="dp-btn dp-btn--ghost" onClick={() => setStep(1)} type="button">← Atrás</button>
            <button className="dp-btn dp-btn--primary" onClick={() => setStep(3)} type="button" disabled={!form.slotId}>
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">task_alt</span>
              Confirmar Cita
            </h2>
          </div>
          <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--dp-muted)' }}>
            Se generará un Pase QR para presentar en la puerta (Gate).
          </p>
          <div className="dp-alert dp-alert--info" style={{ marginBottom: 20 }}>
            <span className="material-symbols-outlined">info</span>
            <div>
              <p style={{ margin: '0 0 4px' }}><b>Vehículo ID:</b> {form.vehicleId}</p>
              <p style={{ margin: '0 0 4px' }}><b>Chofer ID:</b> {form.driverId}</p>
              <p style={{ margin: 0 }}><b>Slot ID:</b> {form.slotId}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button className="dp-btn dp-btn--ghost" onClick={() => setStep(2)} type="button">← Atrás</button>
            <button className="dp-btn dp-btn--orange" onClick={handleSubmit} type="button" disabled={bookMut.isPending}>
              {bookMut.isPending ? 'Procesando…' : 'Confirmar Reserva'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
