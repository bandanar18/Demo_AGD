import { useAuthStore } from '@/lib/auth/auth.store';

export function ClientProfilePage() {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="dp-page" style={{ maxWidth: 640 }}>
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Portal Cliente</span>
          <h1 className="dp-title">Mi Perfil</h1>
          <p className="dp-sub">Actualiza la información de contacto usada para reservas, cotizaciones y soporte.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-card">
        <form style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="dp-form-group">
            <label className="dp-label">Email</label>
            <input type="email" className="dp-input" defaultValue={user?.login ?? ''} />
          </div>
          <div className="dp-form-group">
            <label className="dp-label">Nombre completo</label>
            <input type="text" className="dp-input" placeholder="Nombre del responsable" />
          </div>
          <div className="dp-form-group">
            <label className="dp-label">Teléfono</label>
            <input type="tel" className="dp-input" placeholder="+58 212 555-0000" />
          </div>
          <div className="dp-form-group">
            <label className="dp-label">Empresa</label>
            <input type="text" className="dp-input" placeholder="Razón social o nombre comercial" />
          </div>
          <div className="dp-form-group">
            <label className="dp-label">Dirección fiscal</label>
            <textarea className="dp-input" style={{ minHeight: 80, paddingTop: 10, resize: 'vertical' }}
              placeholder="Dirección asociada a documentación y facturación" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="dp-btn dp-btn--orange">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>save</span>
              Guardar cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
