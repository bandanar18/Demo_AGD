import { useMyAppointments } from '../tos.hooks';
import { useNavigate } from 'react-router-dom';
import QRCode from 'react-qr-code';

const STATUS_CLS: Record<string, string> = {
  confirmed: 'dp-badge--success',
  pending:   'dp-badge--warning',
  cancelled: 'dp-badge--error',
  used:      'dp-badge--neutral',
};

export function AppointmentsPage() {
  const { data: appointments } = useMyAppointments();
  const navigate = useNavigate();

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">TOS — Terminales</span>
          <h1 className="dp-title">Mis Citas Portuarias</h1>
          <p className="dp-sub">Citas programadas para ingreso al Almacén General de Depósito.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => navigate('/dashboard/tos/appointments/new')} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Reservar Cita
        </button>
      </div>

      {!appointments?.length ? (
        <div className="dp-empty" style={{ minHeight: 300 }}>
          <span className="material-symbols-outlined">calendar_month</span>
          <h3>Sin citas programadas</h3>
          <p>Reserva tu primera cita para coordinar el ingreso de mercancía al almacén.</p>
          <button className="dp-btn dp-btn--orange" onClick={() => navigate('/dashboard/tos/appointments/new')} type="button">
            Reservar Cita
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 24 }}>
          {appointments.map((app) => (
            <div key={app.id} className="dp-card" style={{ flexDirection: 'row', padding: 0, overflow: 'hidden' }}>
              {/* QR block */}
              <div style={{ padding: 16, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <QRCode value={app.qrToken} size={120} bgColor="#ffffff" fgColor="#00236f" />
              </div>
              {/* Info block */}
              <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className={`dp-badge ${STATUS_CLS[app.status] ?? 'dp-badge--neutral'}`} style={{ alignSelf: 'flex-start' }}>
                  {app.status}
                </span>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)' }}>
                  {app.slot.date}
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--dp-muted)' }}>
                  Hora: {app.slot.time}
                </p>
                <div style={{ height: 1, background: 'var(--dp-border)', margin: '6px 0' }} />
                <p style={{ margin: 0, fontSize: 12, color: 'var(--dp-muted)' }}>
                  <strong>Vehículo:</strong> {app.vehicle.plateNumber}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--dp-muted)' }}>
                  <strong>Chofer:</strong> {app.driver.fullName}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
