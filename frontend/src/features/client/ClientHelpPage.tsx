export function ClientHelpPage() {
  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Portal Cliente</span>
          <h1 className="dp-title">Soporte y Ayuda</h1>
          <p className="dp-sub">Centraliza preguntas, tickets y solicitudes relacionadas con servicios contratados.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, marginBottom: 32 }}>
        <div className="dp-card" style={{ gap: 16 }}>
          <div className="dp-icon-circle dp-icon-circle--orange" style={{ marginBottom: 8 }}>
            <span className="material-symbols-outlined">support_agent</span>
          </div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--dp-navy)' }}>Crear solicitud</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--dp-muted)', lineHeight: 1.6 }}>
            Reporta dudas sobre cotizaciones, documentos, pagos o estado operativo de un servicio.
          </p>
          <button className="dp-btn dp-btn--orange" type="button">Nuevo ticket</button>
        </div>

        <div className="dp-card" style={{ gap: 16 }}>
          <div className="dp-icon-circle dp-icon-circle--navy" style={{ marginBottom: 8 }}>
            <span className="material-symbols-outlined">help_center</span>
          </div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--dp-navy)' }}>Canales disponibles</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--dp-muted)', lineHeight: 1.6 }}>
            Chat en vivo, centro de ayuda, tutoriales y contacto personalizado para clientes.
          </p>
          <button className="dp-btn dp-btn--ghost" type="button">Abrir centro de ayuda</button>
        </div>
      </div>

      <div className="dp-alert dp-alert--info">
        <span className="material-symbols-outlined">info</span>
        <span>Para soporte urgente llama a nuestro número de atención 24/7: <strong>+58 800-AGD-HELP</strong></span>
      </div>
    </div>
  );
}
