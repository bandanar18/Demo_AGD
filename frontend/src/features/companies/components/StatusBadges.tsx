// Shared badge components — uses dp- design system

const badge = (extra: string): string => `dp-badge ${extra}`;

// ─── Company Status Badge ───────────────────────────────────────────────────

export function CompanyStatusBadge({ active }: { active?: boolean }) {
  return (
    <span className={badge(active ? 'dp-badge--success' : 'dp-badge--neutral')}>
      {active ? 'Activa' : 'Inactiva'}
    </span>
  );
}

// ─── Provider Status Badge ──────────────────────────────────────────────────

const PROVIDER_STATUS: Record<string, { label: string; cls: string }> = {
  pending:   { label: 'Pendiente',  cls: 'dp-badge--warning' },
  verified:  { label: 'Verificado', cls: 'dp-badge--success' },
  suspended: { label: 'Suspendido', cls: 'dp-badge--error' },
  rejected:  { label: 'Rechazado',  cls: 'dp-badge--error' },
  inactive:  { label: 'Inactivo',   cls: 'dp-badge--neutral' },
};

export function ProviderStatusBadge({ status }: { status: string }) {
  const cfg = PROVIDER_STATUS[status];
  return <span className={badge(cfg?.cls ?? 'dp-badge--neutral')}>{cfg?.label ?? status}</span>;
}

// ─── Provider Type Badge ────────────────────────────────────────────────────

const PROVIDER_TYPE_LABELS: Record<string, string> = {
  agd:           'AGD / Almacén',
  carrier:       'Transportista',
  customs_agent: 'Agente Aduanal',
  consolidator:  'Consolidador',
  shipping_line: 'Naviera',
  port_operator: 'Operador Portuario',
  insurer:       'Aseguradora',
  inspection:    'Inspección',
  complementary: 'Complementario',
};

export function ProviderTypeBadge({ type }: { type: string }) {
  return (
    <span className={badge('dp-badge--navy')} style={{ background: 'rgba(0,35,111,0.08)', color: 'var(--dp-navy)' }}>
      {PROVIDER_TYPE_LABELS[type] ?? type}
    </span>
  );
}

// ─── Role Scope Badge ───────────────────────────────────────────────────────

const SCOPE_LABELS: Record<string, string> = {
  admin:         'Admin',
  operator:      'Operador',
  approver:      'Aprobador',
  financial:     'Financiero',
  viewer:        'Solo lectura',
  customs_agent: 'Agente Aduanal',
  driver:        'Conductor',
  dispatcher:    'Despachador',
};

export function RoleScopeBadge({ scope }: { scope: string }) {
  return (
    <span className={badge('dp-badge--info')} style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}>
      {SCOPE_LABELS[scope] ?? scope}
    </span>
  );
}
