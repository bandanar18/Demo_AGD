import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCompanies } from '../companies.hooks';
import { CompanyStatusBadge } from '../components/StatusBadges';

export function CompanyListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage]     = useState(1);

  const { data, isLoading, error } = useCompanies({ search: search || undefined, page, limit: 20 });
  const totalPages = Math.ceil((data?.total ?? 0) / 20);

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Directorio</span>
          <h1 className="dp-title">Empresas</h1>
          <p className="dp-sub">Gestión de empresas registradas en la plataforma.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => navigate('/companies/new')} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Nueva empresa
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <input
          type="search"
          className="dp-input"
          style={{ flex: '1 1 200px', maxWidth: 400 }}
          placeholder="Buscar por nombre, RIF o email…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        {data && (
          <span style={{ fontSize: 13, color: 'var(--dp-muted)' }}>
            {data.total} empresa{data.total !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando empresas…</p></div>
      ) : error ? (
        <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Error al cargar empresas</span></div>
      ) : !data?.data.length ? (
        <div className="dp-empty" style={{ minHeight: 250 }}>
          <span className="material-symbols-outlined">business</span>
          <h3>No hay empresas registradas</h3>
        </div>
      ) : (
        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>{['Nombre', 'RIF', 'Email', 'Ciudad', 'Estado', 'Creada', ''].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {data.data.map((company) => (
                <tr key={company.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/companies/${company.id}`)}>
                  <td style={{ fontWeight: 700 }}>{company.name}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{company.vat ?? '—'}</td>
                  <td style={{ fontSize: 13 }}>{company.email ?? '—'}</td>
                  <td style={{ fontSize: 13 }}>{company.city ?? '—'}</td>
                  <td><CompanyStatusBadge active={company.active} /></td>
                  <td style={{ fontSize: 12, color: 'var(--dp-muted)' }}>{new Date(company.createdAt).toLocaleDateString('es-VE')}</td>
                  <td>
                    <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={(e) => { e.stopPropagation(); navigate(`/companies/${company.id}`); }} type="button">
                      Ver →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > 20 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 20 }}>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} type="button">← Anterior</button>
          <span style={{ color: 'var(--dp-muted)', fontSize: 13 }}>Página {page} de {totalPages}</span>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} type="button">Siguiente →</button>
        </div>
      )}
    </div>
  );
}
