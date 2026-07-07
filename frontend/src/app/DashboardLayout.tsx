import { ReactNode, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';

import { useAuthStore } from '@/lib/auth/auth.store';
import { getDashboardNavGroups } from '@/lib/auth/access';
import { disconnectChatSocket } from '@/features/chat/chat.socket';
import { NotificationDropdown } from '@/features/notifications/components/NotificationDropdown';
import './DashboardLayout.css';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard':                       'Inicio',
  '/dashboard/operations':            'Operaciones',
  '/dashboard/quotations/client':     'Mis Cotizaciones',
  '/dashboard/quotations/provider':   'Cotizaciones Recibidas',
  '/dashboard/orders/client':         'Mis Órdenes',
  '/dashboard/suborders/provider':    'Sub-Órdenes',
  '/dashboard/wms/inventory':         'Inventario WMS',
  '/dashboard/wms/locations':         'Ubicaciones',
  '/dashboard/wms/weighing':          'Pesaje / Romana',
  '/dashboard/tos/slots':             'Gestión de Slots',
  '/dashboard/tos/schedule':          'Agenda de Operaciones',
  '/dashboard/sidunea/mirror':        'SIDUNEA Mirror',
  '/dashboard/discrepancies':         'Conciliaciones',
  '/dashboard/risk/alerts':           'Alertas de Riesgo',
  '/dashboard/finance/billing':       'Facturación',
  '/dashboard/finance/payments':      'Pagos',
  '/dashboard/catalog/services':      'Mis Servicios',
  '/dashboard/admin/users':           'Usuarios',
  '/dashboard/admin/companies':       'Empresas',
};

function usePageTitle() {
  const { pathname } = useLocation();
  for (const [prefix, label] of Object.entries(ROUTE_TITLES)) {
    if (pathname === prefix || pathname.startsWith(prefix + '/')) return label;
  }
  return 'Panel operativo';
}

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pageTitle = usePageTitle();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clear);
  const visibleNavGroups = getDashboardNavGroups(user);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  const logout = () => {
    disconnectChatSocket();
    clearSession();
    navigate('/marketplace', { replace: true });
  };

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="dashboard-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`dashboard-sidebar${sidebarOpen ? ' dashboard-sidebar--open' : ''}`}
        aria-label="Navegacion interna"
      >
        <button className="dashboard-brand" type="button" onClick={() => navigate('/dashboard')}>
          <span>AGD</span>
          <strong>Marketplace Logistico</strong>
          <small>TOS · WMS · SIDUNEA</small>
        </button>

        <div className="dashboard-user-card">
          <span>{user?.login?.slice(0, 2).toUpperCase() || 'AG'}</span>
          <div>
            <strong>{user?.login || 'Usuario AGD'}</strong>
            <small>{user?.roles?.join(' · ') || 'Sesion activa'}</small>
          </div>
        </div>

        <nav className="dashboard-nav">
          {visibleNavGroups.map((group) => (
            <div key={group.label} className="dashboard-nav-group">
              <p>{group.label}</p>
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/dashboard'}>
                  <span className="material-symbols-outlined">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="dashboard-sidebar-footer">
          <button type="button" onClick={() => navigate('/marketplace')}>Ver home publico</button>
          <button className="logout-button" type="button" onClick={logout}>Cerrar sesion</button>
        </div>
      </aside>

      <div className="dashboard-main-wrap">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-left">
            <button
              className="dashboard-topbar-toggle"
              type="button"
              aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setSidebarOpen(v => !v)}
            >
              <span className="material-symbols-outlined">
                {sidebarOpen ? 'close' : 'menu'}
              </span>
            </button>
            <div>
              <span>AGD · Panel operativo</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>
          <div className="dashboard-top-actions" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <NotificationDropdown />
            <button type="button" onClick={() => navigate('/marketplace')}>Home</button>
            <button type="button" onClick={logout}>Cerrar sesion</button>
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
