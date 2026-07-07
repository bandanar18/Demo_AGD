interface AccessUser {
  login?: string | null;
  roles?: string[] | null;
}

export interface DashboardNavGroup {
  label: string;
  items: Array<{ to: string; label: string; icon: string }>;
}

const clientRoleNames = new Set([
  // Roles semilla reales
  'public.client',
  'marketplace / importador',
  'marketplace / exportador',
  // Variantes genéricas
  'cliente',
  'client',
  'customer',
  'importador',
  'exportador',
  'public.registered_unverified',
]);

const roleProfiles = {
  admin: [
    'public.admin',
    'marketplace / superadmin',
    'superadmin', 'admin_funcional', 'admin', 'backoffice',
  ],
  customs: [
    'public.customs_agent',
    'marketplace / agente aduanal',
    'customs_agent', 'agente_aduanal', 'aduana', 'aduanal', 'customs.agent', 'customs.agency_admin', 'customs.document_reviewer', 'customs.coordinator',
  ],
  warehouse: [
    'public.warehouse_operator',
    'public.agd_agent',
    'marketplace / agd almacen',
    'warehouse', 'wms', 'almacen', 'almacenes', 'inventory', 'agd.admin', 'agd.warehouse_supervisor', 'agd.reception_operator', 'agd.scale_operator', 'agd.wms_operator', 'agd.dispatch_operator', 'agd.inspector',
  ],
  transport: [
    'public.carrier',
    'marketplace / transportista',
    'driver', 'dispatcher', 'transportista', 'transporte', 'tos', 'carrier', 'carrier.admin', 'carrier.dispatcher', 'carrier.driver', 'carrier.tracking_operator',
  ],
  yard: [
    'marketplace / patio contenedores',
    'container_yard', 'yard', 'patio', 'patio_contenedores', 'contenedores', 'container_operator', 'yard_operator',
  ],
  port: [
    'marketplace / tos operador',
    'port_operator', 'operador_portuario', 'portuario', 'puerto', 'tos.admin', 'tos.appointment_planner', 'tos.gate_operator', 'tos.yard_operator', 'tos.dock_operator', 'tos.container_controller',
  ],
  risk: [
    'public.compliance_officer',
    'risk', 'risk_manager', 'compliance', 'auditor', 'audit.document_auditor', 'audit.compliance_officer', 'audit.release_approver', 'audit.institutional_observer',
  ],
  provider: ['provider', 'proveedor', 'service_provider', 'provider.shipping_line', 'provider.consolidator', 'provider.inspection', 'provider.complementary'],
  operations: ['operator', 'operador', 'operations', 'approver', 'viewer'],
  finance: ['financial', 'finanzas', 'billing', 'facturacion', 'finance.commercial_exec', 'finance.commercial_manager', 'finance.financial_operator', 'finance.financial_manager', 'finance.settlement_approver'],
};

const clientAllowedExactPaths = new Set([
  '/dashboard',
  '/dashboard/profile',
  '/dashboard/cart',
  '/dashboard/quotations/client',
  '/dashboard/orders',
  '/dashboard/help',
  '/dashboard/operations',
  '/dashboard/billing',
  '/dashboard/documents',
]);

const adminAllowedExactPaths = new Set([
  '/dashboard',
  '/dashboard/profile',
  '/companies',
  '/companies/new',
  '/providers',
  '/providers/new',
  '/dashboard/services',
  '/dashboard/services/new',
  '/dashboard/cart',
  '/dashboard/quotations/client',
  '/dashboard/quotations/provider',
  '/dashboard/orders',
  '/dashboard/operations',
  '/dashboard/container-yard',
  '/dashboard/tos/transport',
  '/dashboard/tos/appointments',
  '/dashboard/tos/appointments/new',
  '/dashboard/tos/gate-control',
  '/dashboard/tos/tracking',
  '/dashboard/wms/locations',
  '/dashboard/wms/weighing',
  '/dashboard/wms/inventory',
  '/dashboard/sidunea/mirror',
  '/dashboard/risk/alerts',
  '/dashboard/discrepancies',
  '/dashboard/billing',
  '/dashboard/billing/payments',
  '/dashboard/billing/settlements',
  '/dashboard/analytics',
  '/dashboard/tos/slots',
  '/dashboard/admin/providers',
  '/dashboard/admin/superadmin',
  '/dashboard/admin/users',
  '/dashboard/admin/categories',
  '/dashboard/admin/applications',
  '/dashboard/applications',
  '/dashboard/documents',
  '/dashboard/shipping/vessels',
  '/dashboard/shipping/voyages',
]);

const profileAllowedPaths: Record<string, string[]> = {
  provider: ['/dashboard', '/providers', '/dashboard/services', '/dashboard/services/new', '/dashboard/quotations/provider', '/dashboard/orders', '/dashboard/applications', '/dashboard/documents'],
  operations: ['/dashboard', '/dashboard/operations', '/dashboard/orders', '/dashboard/quotations/provider', '/dashboard/discrepancies'],
  customs: [
    '/dashboard',
    '/dashboard/profile',
    '/dashboard/services', '/dashboard/services/new',
    '/dashboard/quotations/provider',
    '/dashboard/billing', '/dashboard/documents',
    '/dashboard/applications',
  ],
  warehouse: ['/dashboard', '/dashboard/analytics', '/dashboard/wms/locations', '/dashboard/wms/weighing', '/dashboard/wms/inventory', '/dashboard/tos/appointments', '/dashboard/tos/slots', '/dashboard/discrepancies', '/dashboard/documents'],
  yard: [
    '/dashboard',
    '/dashboard/container-yard',
    '/dashboard/wms/locations',
    '/dashboard/wms/inventory',
    '/dashboard/tos/appointments',
    '/dashboard/tos/gate-control',
    '/dashboard/tos/tracking',
  ],
  transport: [
    '/dashboard',
    '/dashboard/services', '/dashboard/services/new',
    '/dashboard/quotations/provider',
    '/dashboard/orders',
    '/dashboard/billing', '/dashboard/billing/payments',
    '/dashboard/tos/transport', '/dashboard/tos/appointments', '/dashboard/tos/appointments/new', '/dashboard/tos/gate-control', '/dashboard/tos/tracking',
    '/dashboard/applications',
    '/dashboard/documents',
  ],
  port: ['/dashboard', '/dashboard/operations', '/dashboard/tos/appointments', '/dashboard/tos/gate-control', '/dashboard/discrepancies', '/dashboard/documents'],
  finance: ['/dashboard', '/dashboard/billing', '/dashboard/billing/settlements', '/dashboard/billing/payments', '/dashboard/orders', '/dashboard/quotations/client', '/dashboard/quotations/provider', '/dashboard/documents'],
  risk: ['/dashboard', '/dashboard/analytics', '/dashboard/risk/alerts', '/dashboard/sidunea/mirror', '/dashboard/operations', '/dashboard/discrepancies', '/dashboard/documents'],
};

const allNavGroups: DashboardNavGroup[] = [
  {
    label: 'Operacion',
    items: [
      { to: '/dashboard', label: 'Control Tower', icon: 'dashboard' },
      { to: '/dashboard/analytics', label: 'Analytics', icon: 'bar_chart' },
      { to: '/dashboard/operations', label: 'Operaciones', icon: 'folder_open' },
      { to: '/dashboard/cart', label: 'Carrito', icon: 'shopping_cart' },
      { to: '/dashboard/quotations/client', label: 'Cotizaciones cliente', icon: 'request_quote' },
      { to: '/dashboard/quotations/provider', label: 'Cotizaciones proveedor', icon: 'contact_page' },
      { to: '/dashboard/documents', label: 'Documentos maestros', icon: 'folder_copy' },
    ],
  },
  {
    label: 'Marketplace',
    items: [
      { to: '/companies', label: 'Empresas', icon: 'business' },
      { to: '/providers', label: 'Proveedores', icon: 'storefront' },
      { to: '/dashboard/services', label: 'Servicios publicados', icon: 'category' },
    ],
  },
  {
    label: 'TOS / WMS',
    items: [
      { to: '/dashboard/tos/slots', label: 'Gestión de Slots', icon: 'calendar_month' },
      { to: '/dashboard/container-yard', label: 'Patio de contenedores', icon: 'view_in_ar' },
      { to: '/dashboard/tos/transport', label: 'Transporte TOS', icon: 'local_shipping' },
      { to: '/dashboard/tos/tracking', label: 'Rastreo de Transporte', icon: 'gps_fixed' },
      { to: '/dashboard/tos/appointments', label: 'Citas', icon: 'event' },
      { to: '/dashboard/tos/gate-control', label: 'Gate control', icon: 'sensor_door' },
      { to: '/dashboard/wms/locations', label: 'Ubicaciones WMS', icon: 'location_on' },
      { to: '/dashboard/wms/weighing', label: 'Pesaje', icon: 'scale' },
      { to: '/dashboard/wms/inventory', label: 'Inventario', icon: 'inventory_2' },
    ],
  },
  {
    label: 'Naviera / Shipping',
    items: [
      { to: '/dashboard/shipping/vessels', label: 'Gestión de Buques', icon: 'directions_boat' },
      { to: '/dashboard/shipping/voyages', label: 'Itinerarios y Viajes', icon: 'route' },
    ],
  },
  {
    label: 'Gobernanza',
    items: [
      { to: '/dashboard/discrepancies', label: 'Conciliación', icon: 'balance' },
      { to: '/dashboard/sidunea/mirror', label: 'SIDUNEA Mirror', icon: 'sync' },
      { to: '/dashboard/risk/alerts', label: 'Riesgo y alertas', icon: 'shield' },
    ],
  },
  {
    label: 'Finanzas',
    items: [
      { to: '/dashboard/billing', label: 'Facturación', icon: 'receipt_long' },
      { to: '/dashboard/billing/settlements', label: 'Liquidaciones', icon: 'payments' },
      { to: '/dashboard/billing/payments', label: 'Control de Pagos', icon: 'price_check' },
      { to: '/dashboard/orders', label: 'Órdenes', icon: 'list_alt' },
    ],
  },
  {
    label: 'Administración',
    items: [
      { to: '/dashboard/admin/superadmin',  label: 'Superadmin Dashboard', icon: 'admin_panel_settings' },
      { to: '/dashboard/admin/providers',   label: 'Verificar Proveedores', icon: 'verified' },
      { to: '/dashboard/admin/users',       label: 'Gestionar Usuarios',    icon: 'manage_accounts' },
      { to: '/dashboard/admin/categories',  label: 'Categorías',            icon: 'category' },
      { to: '/dashboard/admin/applications', label: 'Habilitaciones',        icon: 'fact_check' },
    ],
  },
  {
    label: 'Mi cuenta',
    items: [
      { to: '/dashboard/profile', label: 'Mi perfil', icon: 'person' },
      { to: '/dashboard/applications', label: 'Mi habilitación', icon: 'assignment_ind' },
    ],
  },
];

const clientNavGroups: DashboardNavGroup[] = [
  {
    label: 'Mi operativa',
    items: [
      { to: '/dashboard',                    label: 'Inicio',            icon: 'home' },
      { to: '/dashboard/quotations/client',  label: 'Mis cotizaciones',  icon: 'request_quote' },
      { to: '/dashboard/orders',             label: 'Mis servicios',     icon: 'work_history' },
    ],
  },
];

function normalizeRoles(user?: AccessUser | null) {
  return (user?.roles ?? []).map((role) => role.toLowerCase());
}

function hasAnyRole(user: AccessUser | null | undefined, names: string[]) {
  const roles = normalizeRoles(user);
  return roles.some((role) => names.includes(role));
}

function getProfiles(user?: AccessUser | null) {
  return Object.entries(roleProfiles)
    .filter(([, names]) => hasAnyRole(user, names))
    .map(([profile]) => profile);
}

export function isFinalClientUser(user?: AccessUser | null) {
  const roles = normalizeRoles(user);
  return roles.some((role) => clientRoleNames.has(role));
}

export function getRoleProfile(user?: AccessUser | null): string | null {
  const profiles = getProfiles(user);
  const priority: (keyof typeof roleProfiles)[] = [
    'admin', 'customs', 'yard', 'warehouse', 'transport', 'port', 'risk', 'finance', 'provider', 'operations',
  ];
  for (const p of priority) {
    if (profiles.includes(p)) return p;
  }
  return null;
}

export function canFinalClientAccessPath(pathname: string) {
  if (clientAllowedExactPaths.has(pathname)) return true;

  const quotationDetailMatch = pathname.match(/^\/dashboard\/quotations\/([^/]+)$/);
  if (quotationDetailMatch && !['client', 'provider'].includes(quotationDetailMatch[1])) return true;

  return !!pathname.match(/^\/dashboard\/operations\/([^/]+)$/);
}

export function canAccessDashboardPath(user: AccessUser | null | undefined, pathname: string) {
  if (isFinalClientUser(user)) return canFinalClientAccessPath(pathname);
  if (hasAnyRole(user, roleProfiles.admin)) return canAdminAccessPath(pathname);

  const allowedPaths = new Set(['/dashboard']);
  getProfiles(user).forEach((profile) => {
    profileAllowedPaths[profile]?.forEach((path) => allowedPaths.add(path));
  });

  if (allowedPaths.has(pathname)) return true;

  const quotationMatch = pathname.match(/^\/dashboard\/quotations\/([^/]+)$/);
  if (quotationMatch) {
    const segment = quotationMatch[1];
    // Las listas client/provider se muestran solo si el perfil las tiene explícitamente.
    if (segment === 'client' || segment === 'provider') return allowedPaths.has(pathname);
    // El detalle de una cotización individual (/dashboard/quotations/:id) requiere acceso a cualquiera de las dos vistas.
    return allowedPaths.has('/dashboard/quotations/client') || allowedPaths.has('/dashboard/quotations/provider');
  }

  if (pathname.match(/^\/dashboard\/services\/[^/]+\/edit$/)) return allowedPaths.has('/dashboard/services');

  if (pathname.match(/^\/dashboard\/operations\/[^/]+$/)) return allowedPaths.has('/dashboard/operations');
  if (pathname.match(/^\/dashboard\/container-yard$/)) return allowedPaths.has('/dashboard/container-yard');
  if (pathname.match(/^\/dashboard\/operations\/cases\/[^/]+$/)) return allowedPaths.has('/dashboard/operations');
  if (pathname.match(/^\/dashboard\/discrepancies\/([^/]+)$/)) return allowedPaths.has('/dashboard/discrepancies');
  if (pathname.match(/^\/companies\/([^/]+)$/)) return allowedPaths.has('/companies');
  if (pathname.match(/^\/providers\/([^/]+)$/)) return allowedPaths.has('/providers');

  return false;
}

export function getDashboardNavGroups(user?: AccessUser | null): DashboardNavGroup[] {
  if (isFinalClientUser(user)) return clientNavGroups;
  if (hasAnyRole(user, roleProfiles.admin)) return allNavGroups;

  return allNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessDashboardPath(user, item.to)),
    }))
    .filter((group) => group.items.length > 0);
}

function canAdminAccessPath(pathname: string) {
  if (adminAllowedExactPaths.has(pathname)) return true;
  return [
    /^\/companies\/[^/]+$/,
    /^\/providers\/[^/]+$/,
    /^\/dashboard\/operations\/[^/]+$/,
    /^\/dashboard\/operations\/cases\/[^/]+$/,
    /^\/dashboard\/quotations\/[^/]+$/,
    /^\/dashboard\/discrepancies\/[^/]+$/,
    /^\/dashboard\/admin\/providers(\/[^/]+)?$/,
    /^\/dashboard\/admin\/superadmin$/,
    /^\/dashboard\/admin\/users$/,
    /^\/dashboard\/services\/[^/]+\/edit$/,
    /^\/dashboard\/shipping\/vessels$/,
    /^\/dashboard\/shipping\/voyages$/,
    /^\/dashboard\/billing\/payments$/,
    /^\/dashboard\/billing\/settlements$/,
    /^\/dashboard\/tos\/tracking$/,
  ].some((pattern) => pattern.test(pathname));
}
