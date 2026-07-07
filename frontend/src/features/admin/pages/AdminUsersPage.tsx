import { useNavigate } from 'react-router-dom';

export function AdminUsersPage() {
  const navigate = useNavigate();

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Administración del Sistema</span>
          <h1 className="dp-title">Gestión de Usuarios</h1>
          <p className="dp-sub">Administración de cuentas, roles y permisos del sistema.</p>
          <div className="dp-divider" />
        </div>
        <button
          type="button"
          className="dp-btn dp-btn--ghost"
          onClick={() => navigate('/dashboard/admin/superadmin')}
        >
          ← Volver al Superadmin
        </button>
      </div>

      <div className="dp-empty" style={{ minHeight: 360 }}>
        <span className="material-symbols-outlined">construction</span>
        <h3>Módulo en construcción</h3>
        <p style={{ maxWidth: 420 }}>
          La gestión avanzada de usuarios (invitaciones, cambio de roles RBAC, suspensión de cuentas)
          estará disponible próximamente.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="button"
            className="dp-btn dp-btn--primary"
            onClick={() => navigate('/dashboard/admin/providers')}
          >
            Verificar Proveedores
          </button>
          <button
            type="button"
            className="dp-btn dp-btn--ghost"
            onClick={() => navigate('/dashboard/admin/superadmin')}
          >
            Ver Superadmin Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
