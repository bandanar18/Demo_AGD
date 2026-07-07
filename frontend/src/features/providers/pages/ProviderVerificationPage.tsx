import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useProvider, useProviders, useVerifyProvider, useProviderVerifications } from '../providers.hooks';
import type { Provider, ProviderVerification } from '../providers.api';

const STATUS_CFG: Record<string, { label: string; cls: string; topColor: string }> = {
  pending:   { label: 'Pendiente',  cls: 'dp-badge--warning', topColor: 'var(--dp-warning)' },
  verified:  { label: 'Verificado', cls: 'dp-badge--success', topColor: 'var(--dp-success)' },
  suspended: { label: 'Suspendido', cls: 'dp-badge--orange',  topColor: 'var(--dp-orange)'  },
  rejected:  { label: 'Rechazado', cls: 'dp-badge--error',   topColor: 'var(--dp-error)'   },
  inactive:  { label: 'Inactivo',  cls: 'dp-badge--neutral', topColor: 'var(--dp-muted)'   },
};

const TYPE_LABEL: Record<string, string> = {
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

const ACTION_OPTIONS = [
  { value: 'verified',    label: 'Aprobar / Verificar', cls: 'dp-btn--primary' },
  { value: 'rejected',    label: 'Rechazar',            cls: 'dp-btn--danger-ghost' },
  { value: 'suspended',   label: 'Suspender',           cls: 'dp-btn--danger-ghost' },
  { value: 'reactivated', label: 'Reactivar',           cls: 'dp-btn--ghost' },
] as const;

const ACTION_ALERT_CLS: Record<string, string> = {
  verified:    'dp-alert--success',
  rejected:    'dp-alert--error',
  suspended:   'dp-alert--warning',
  reactivated: 'dp-alert--info',
};

// ─── Verification history ─────────────────────────────────────────────────────

function VerificationHistory({ providerId }: { providerId: string }) {
  const { data: history = [], isLoading } = useProviderVerifications(providerId);

  if (isLoading) return <div className="dp-loading" style={{ padding: 16 }}><div className="dp-loading-spinner" /><p>Cargando historial…</p></div>;
  if (!history.length) return (
    <div className="dp-empty" style={{ padding: '20px 0' }}>
      <span className="material-symbols-outlined">history</span>
      <h3>Sin historial</h3>
      <p>No hay verificaciones registradas para este proveedor.</p>
    </div>
  );

  return (
    <div className="dp-timeline">
      {history.map((v: ProviderVerification) => {
        const dotCls = v.action === 'verified' ? 'dp-tl-dot--success'
          : v.action === 'rejected'  ? 'dp-tl-dot--error'
          : v.action === 'suspended' ? 'dp-tl-dot--warning'
          : 'dp-tl-dot--navy';
        return (
          <div key={v.id} className="dp-tl-item">
            <div className={`dp-tl-dot ${dotCls}`} />
            <div className="dp-tl-body">
              <div className="dp-tl-date">{new Date(v.createdAt).toLocaleString('es-VE')}</div>
              <div className="dp-tl-text" style={{ fontWeight: 700 }}>{v.action}</div>
              {v.notes && <div className="dp-tl-text">{v.notes}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Verify panel ─────────────────────────────────────────────────────────────

function VerifyPanel({ provider }: { provider: Provider }) {
  const verifyMutation = useVerifyProvider(String(provider.id));
  const [action, setAction] = useState<'verified' | 'rejected' | 'suspended' | 'reactivated'>('verified');
  const [notes, setNotes]   = useState('');
  const [error, setError]   = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await verifyMutation.mutateAsync({ action, notes: notes.trim() || undefined });
      setSuccess(`Proveedor ${ACTION_OPTIONS.find((o) => o.value === action)?.label ?? action} exitosamente.`);
      setNotes('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al procesar la acción.');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <p className="dp-overline" style={{ marginBottom: 10 }}>Acción de Verificación</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ACTION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setAction(opt.value)}
              className={`dp-btn dp-btn--sm ${action === opt.value ? opt.cls : 'dp-btn--ghost'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="dp-form-group">
        <label className="dp-label">Notas / Justificación</label>
        <textarea
          className="dp-input"
          style={{ minHeight: 80, paddingTop: 10, resize: 'vertical' }}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Motivo de la decisión, observaciones, etc."
        />
      </div>
      {error   && <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>{error}</span></div>}
      {success && <div className={`dp-alert ${ACTION_ALERT_CLS[action] ?? 'dp-alert--success'}`}><span className="material-symbols-outlined">check_circle</span><span>{success}</span></div>}
      <button
        type="submit"
        className={`dp-btn ${ACTION_OPTIONS.find((o) => o.value === action)?.cls ?? 'dp-btn--primary'}`}
        disabled={verifyMutation.isPending}
        style={{ width: '100%', justifyContent: 'center' }}
      >
        {verifyMutation.isPending ? 'Procesando…' : `Confirmar: ${ACTION_OPTIONS.find((o) => o.value === action)?.label}`}
      </button>
    </form>
  );
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

function ProviderDetail({ providerId }: { providerId: string }) {
  const { data: provider, isLoading } = useProvider(providerId);
  const [tab, setTab] = useState<'info' | 'verify' | 'history'>('info');

  if (isLoading) return <div className="dp-loading" style={{ padding: 32 }}><div className="dp-loading-spinner" /><p>Cargando proveedor…</p></div>;
  if (!provider) return null;

  const st = STATUS_CFG[provider.status] ?? STATUS_CFG.pending;

  const TABS = [
    { key: 'info',    label: 'Información', icon: 'info'           },
    { key: 'verify',  label: 'Verificar',   icon: 'verified_user'  },
    { key: 'history', label: 'Historial',   icon: 'history'        },
  ] as const;

  return (
    <div className="dp-card" style={{ position: 'sticky', top: 20 }}>
      {/* Header */}
      <div style={{ marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--dp-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: 'var(--dp-navy)' }}>{provider.legalName}</h2>
          <span className={`dp-badge ${st.cls}`}>{st.label}</span>
        </div>
        {provider.tradeName && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--dp-muted)' }}>{provider.tradeName}</p>}
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--dp-orange)', fontWeight: 600 }}>
          {TYPE_LABEL[provider.providerType]} · RIF: {provider.taxId ?? 'N/D'}
        </p>
      </div>

      {/* Tabs */}
      <div className="dp-tabs" style={{ marginBottom: 16 }}>
        {TABS.map((t) => (
          <button key={t.key} className={`dp-tab${tab === t.key ? ' dp-tab--active' : ''}`} onClick={() => setTab(t.key)} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 4 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Info tab */}
      {tab === 'info' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
          {[
            { label: 'ID',           val: String(provider.id) },
            { label: 'Slug',         val: `/providers/${provider.slug}`, mono: true },
            { label: 'Rating',       val: `${Number(provider.ratingAverage).toFixed(1)} ★ (${provider.ratingCount} reseñas)` },
            { label: 'Activo',       val: provider.active ? 'Sí' : 'No' },
            { label: 'Creado',       val: new Date(provider.createdAt).toLocaleString('es-VE') },
            { label: 'Actualizado',  val: new Date(provider.updatedAt).toLocaleString('es-VE') },
          ].map(({ label, val, mono }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: 'var(--dp-muted)', flexShrink: 0 }}>{label}</span>
              <span style={{ fontWeight: 500, textAlign: 'right', wordBreak: 'break-all', fontFamily: mono ? 'monospace' : undefined, fontSize: mono ? 12 : undefined }}>
                {val}
              </span>
            </div>
          ))}
          {provider.profile && (
            <>
              <div style={{ borderTop: '1px solid var(--dp-border)', paddingTop: 10, marginTop: 4 }}>
                <p className="dp-overline">Perfil Público</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: 'var(--dp-muted)' }}>Publicado</span>
                <span className={`dp-badge ${provider.profile.published ? 'dp-badge--success' : 'dp-badge--neutral'}`}>
                  {provider.profile.published ? 'Sí' : 'No'}
                </span>
              </div>
              {provider.profile.headline && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ color: 'var(--dp-muted)' }}>Titular</span>
                  <span style={{ fontWeight: 500, textAlign: 'right' }}>{provider.profile.headline}</span>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'verify'  && <VerifyPanel provider={provider} />}
      {tab === 'history' && <VerificationHistory providerId={providerId} />}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function ProviderVerificationPage() {
  const navigate = useNavigate();
  const { id: urlId } = useParams<{ id?: string }>();

  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter]   = useState('');
  const [selectedId, setSelectedId]   = useState<string | null>(urlId ?? null);

  const { data: providersData, isLoading } = useProviders({
    search: search || undefined,
    status: (statusFilter as any) || undefined,
    provider_type: (typeFilter as any) || undefined,
    limit: 100,
  });

  const providers = providersData?.data ?? [];
  const counts = providers.reduce((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Administración del Sistema</span>
          <h1 className="dp-title">Verificación de Proveedores</h1>
          <p className="dp-sub">Administra el estado de los proveedores registrados en el marketplace.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--ghost" onClick={() => navigate('/providers')} type="button">
          Ver directorio público
        </button>
      </div>

      {/* KPIs as clickable status filters */}
      <div className="dp-kpi-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 24 }}>
        {Object.entries(STATUS_CFG).map(([key, cfg]) => (
          <button
            key={key}
            onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
            type="button"
            className={`dp-kpi-card ${statusFilter === key ? 'dp-kpi-card--link' : ''}`}
            style={{ borderTop: `3px solid ${cfg.topColor}`, cursor: 'pointer', textAlign: 'left' }}
          >
            <div className="dp-kpi-label">{cfg.label}</div>
            <div className="dp-kpi-value" style={{ fontSize: 24 }}>{counts[key] ?? 0}</div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <input
          type="text"
          className="dp-input"
          style={{ flex: '1 1 200px' }}
          placeholder="Buscar por nombre, RIF, slug…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="dp-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">Todos los tipos</option>
          {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: 20, alignItems: 'start' }}>
        {/* Provider list */}
        <div className="dp-table-wrap">
          {isLoading ? (
            <div className="dp-loading" style={{ padding: 40 }}><div className="dp-loading-spinner" /><p>Cargando proveedores…</p></div>
          ) : providers.length === 0 ? (
            <div className="dp-empty" style={{ padding: 40 }}>
              <span className="material-symbols-outlined">group</span>
              <h3>Sin proveedores con los filtros actuales</h3>
            </div>
          ) : (
            <table className="dp-table">
              <thead>
                <tr>{['Proveedor', 'Tipo', 'Estado', 'RIF', 'Registro'].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {providers.map((p) => {
                  const st = STATUS_CFG[p.status] ?? STATUS_CFG.pending;
                  return (
                    <tr
                      key={p.id}
                      style={{ cursor: 'pointer', background: selectedId === String(p.id) ? 'rgba(0,35,111,0.05)' : undefined }}
                      onClick={() => setSelectedId(String(p.id))}
                    >
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.legalName}</div>
                        {p.tradeName && <div style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{p.tradeName}</div>}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{TYPE_LABEL[p.providerType] ?? p.providerType}</td>
                      <td><span className={`dp-badge ${st.cls}`}>{st.label}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{p.taxId ?? '—'}</td>
                      <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{new Date(p.createdAt).toLocaleDateString('es-VE')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail panel */}
        {selectedId ? (
          <ProviderDetail providerId={selectedId} />
        ) : (
          <div className="dp-empty" style={{ minHeight: 300 }}>
            <span className="material-symbols-outlined">verified_user</span>
            <h3>Sin selección</h3>
            <p>Selecciona un proveedor de la lista para ver su detalle y gestionar su verificación.</p>
          </div>
        )}
      </div>
    </div>
  );
}
