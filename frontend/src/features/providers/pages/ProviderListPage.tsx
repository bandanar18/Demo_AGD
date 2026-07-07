import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProviders } from '../providers.hooks';
import { ProviderQueryParams, ProviderStatus, ProviderType } from '../providers.api';
import { ProviderStatusBadge, ProviderTypeBadge } from '../../companies/components/StatusBadges';

const TYPE_OPTIONS: { value: ProviderType | ''; label: string }[] = [
  { value: '', label: 'Todos los tipos' },
  { value: 'agd',           label: 'AGD' },
  { value: 'carrier',       label: 'Transportista' },
  { value: 'customs_agent', label: 'Agente Aduanal' },
  { value: 'consolidator',  label: 'Consolidador' },
  { value: 'shipping_line', label: 'Naviera' },
  { value: 'port_operator', label: 'Operador Portuario' },
  { value: 'insurer',       label: 'Aseguradora' },
  { value: 'inspection',    label: 'Inspección' },
  { value: 'complementary', label: 'Complementario' },
];

const STATUS_OPTIONS: { value: ProviderStatus | ''; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'pending',   label: 'Pendiente' },
  { value: 'verified',  label: 'Verificado' },
  { value: 'suspended', label: 'Suspendido' },
  { value: 'rejected',  label: 'Rechazado' },
  { value: 'inactive',  label: 'Inactivo' },
];

export function ProviderListPage() {
  const navigate = useNavigate();
  const [search, setSearch]           = useState('');
  const [providerType, setProviderType] = useState<ProviderType | ''>('');
  const [status, setStatus]           = useState<ProviderStatus | ''>('');
  const [page, setPage]               = useState(1);

  const params: ProviderQueryParams = {
    search: search || undefined,
    provider_type: providerType || undefined,
    status: status || undefined,
    page, limit: 20,
  };

  const { data, isLoading, error } = useProviders(params);
  const totalPages = Math.ceil((data?.total ?? 0) / 20);

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Marketplace AGD</span>
          <h1 className="dp-title">Proveedores</h1>
          <p className="dp-sub">Directorio de proveedores logísticos de la plataforma AGD.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => navigate('/providers/new')} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Registrar proveedor
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
        <input
          type="search"
          className="dp-input"
          style={{ flex: '1 1 200px', maxWidth: 360 }}
          placeholder="Buscar por nombre o slug…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select className="dp-select" value={providerType} onChange={(e) => { setProviderType(e.target.value as ProviderType | ''); setPage(1); }}>
          {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select className="dp-select" value={status} onChange={(e) => { setStatus(e.target.value as ProviderStatus | ''); setPage(1); }}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {data && (
          <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--dp-muted)' }}>
            {data.total} proveedor{data.total !== 1 ? 'es' : ''}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando proveedores…</p></div>
      ) : error ? (
        <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Error al cargar proveedores</span></div>
      ) : !data?.data.length ? (
        <div className="dp-empty" style={{ minHeight: 280 }}>
          <span className="material-symbols-outlined">group</span>
          <h3>No hay proveedores con los filtros actuales</h3>
          <button className="dp-btn dp-btn--orange" onClick={() => navigate('/providers/new')} type="button">
            Registrar el primer proveedor
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.data.map((provider) => (
            <div
              key={provider.id}
              className="dp-card"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 16, cursor: 'pointer' }}
              onClick={() => navigate(`/providers/${provider.id}`)}
            >
              {/* Avatar */}
              <div style={{
                width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                background: 'linear-gradient(135deg, var(--dp-navy), #3b5fc0)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, fontWeight: 800, color: '#fff',
              }}>
                {provider.legalName.slice(0, 2).toUpperCase()}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                  <strong style={{ fontSize: 15, color: 'var(--dp-navy)' }}>{provider.legalName}</strong>
                  <ProviderStatusBadge status={provider.status} />
                </div>
                {provider.tradeName && <div style={{ fontSize: 13, color: 'var(--dp-muted)', marginBottom: 4 }}>{provider.tradeName}</div>}
                <ProviderTypeBadge type={provider.providerType} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--dp-muted)' }}>/{provider.slug}</span>
                {Number(provider.ratingAverage) > 0 && (
                  <span style={{ fontSize: 13, color: '#d97706', fontWeight: 700 }}>★ {Number(provider.ratingAverage).toFixed(1)}</span>
                )}
                <button
                  className="dp-btn dp-btn--ghost dp-btn--sm"
                  onClick={(e) => { e.stopPropagation(); navigate(`/providers/${provider.id}`); }}
                  type="button"
                >
                  Ver →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.total > 20 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 24 }}>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} type="button">← Anterior</button>
          <span style={{ color: 'var(--dp-muted)', fontSize: 13 }}>Página {page} de {totalPages}</span>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} type="button">Siguiente →</button>
        </div>
      )}
    </div>
  );
}
