import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api/client';

interface AuditLog {
  id: string;
  eventType: string;
  entitySchema: string;
  entityTable: string;
  entityId: string | null;
  actorUserId: string | null;
  actorLogin: string | null;
  occurredAt: string;
  ipAddress: string | null;
}

function useAuditLogs(search: string) {
  const [logs, setLogs]       = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  const fetch = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '60' });
    if (search) params.set('search', search);
    api.get<AuditLog[]>(`/analytics/audit-logs?${params}`)
      .then((r: any) => setLogs(r.data))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetch, 300);
    return () => clearTimeout(t);
  }, [fetch]);

  return { logs, loading };
}

const MODULES = [
  {
    icon: 'group',
    title: 'Usuarios y Roles',
    desc: 'Administración de usuarios del sistema, asignación de perfiles RBAC y control de acceso granular.',
    actions: [
      { label: 'Gestionar Usuarios', path: '/dashboard/admin/users', primary: true },
      { label: 'Verificar Proveedores', path: '/dashboard/admin/providers', primary: false },
    ],
  },
  {
    icon: 'tune',
    title: 'Parámetros de Configuración',
    desc: 'Ajustes globales: umbrales de riesgo, reglas de comisiones, SLAs y configuraciones por módulo.',
    actions: [
      { label: 'Ver Analytics', path: '/dashboard/analytics', primary: true },
    ],
  },
  {
    icon: 'policy',
    title: 'Auditoría y Logs',
    desc: 'Registro detallado de actividad, cambios en estados críticos y rastreo de accesos.',
    actions: [],
    auditBtn: true,
  },
  {
    icon: 'table_chart',
    title: 'Reportes',
    desc: 'Exportar datos de operaciones y financiero en formato CSV para análisis externo.',
    actions: [],
    csvHref: '/api/v1/reports/operations/csv',
  },
];

export function SuperadminDashboardPage() {
  const navigate  = useNavigate();
  const [view, setView]     = useState<'grid' | 'audit'>('grid');
  const [search, setSearch] = useState('');
  const { logs, loading }   = useAuditLogs(view === 'audit' ? search : '');

  return (
    <div className="dp-page">
      {/* Header */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Administración del Sistema</span>
          <h1 className="dp-title">Superadmin Dashboard</h1>
          <p className="dp-sub">
            Gestión general del marketplace, usuarios, roles y parámetros de configuración.
          </p>
          <div className="dp-divider" />
        </div>
        {view === 'audit' && (
          <button className="dp-btn dp-btn--ghost" onClick={() => setView('grid')} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_back</span>
            Volver al Panel
          </button>
        )}
      </div>

      {view === 'grid' ? (
        <div className="dp-action-grid">
          {MODULES.map((m) => (
            <div className="dp-action-tile" key={m.title}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="dp-icon-circle dp-icon-circle--navy">
                  <span className="material-symbols-outlined">{m.icon}</span>
                </div>
                <h3 className="dp-action-tile-title">{m.title}</h3>
              </div>
              <p className="dp-action-tile-desc">{m.desc}</p>
              <div className="dp-action-tile-footer">
                {m.actions.map((a) => (
                  <button
                    key={a.label}
                    className={`dp-btn dp-btn--sm ${a.primary ? 'dp-btn--primary' : 'dp-btn--ghost'}`}
                    onClick={() => navigate(a.path)}
                    type="button"
                  >
                    {a.label}
                  </button>
                ))}
                {m.auditBtn && (
                  <button
                    className="dp-btn dp-btn--sm dp-btn--primary"
                    onClick={() => setView('audit')}
                    type="button"
                  >
                    Ver Logs de Auditoría
                  </button>
                )}
                {m.csvHref && (
                  <a
                    className="dp-btn dp-btn--sm dp-btn--primary"
                    href={m.csvHref}
                    download
                    style={{ textDecoration: 'none' }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }}>download</span>
                    Exportar CSV
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="dp-card">
          <div className="dp-card-header">
            <h2 className="dp-card-title">
              <span className="material-symbols-outlined">policy</span>
              Audit Trail Viewer
            </h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--dp-muted)' }}>search</span>
              <input
                className="dp-input"
                style={{ width: 300 }}
                type="text"
                placeholder="Buscar por usuario, entidad o acción…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="dp-loading">
              <div className="dp-loading-spinner" />
              <p>Cargando registros…</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="dp-empty">
              <span className="material-symbols-outlined">policy</span>
              <h3>Sin registros</h3>
              <p>
                {search
                  ? 'No se encontraron registros con ese criterio.'
                  : 'Los registros aparecerán aquí conforme el sistema registre actividad.'}
              </p>
            </div>
          ) : (
            <div className="dp-table-wrap">
              <table className="dp-table">
                <thead>
                  <tr>
                    <th>Fecha y Hora</th>
                    <th>Acción / Evento</th>
                    <th>Tabla</th>
                    <th>ID</th>
                    <th>Actor</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        {new Date(log.occurredAt).toLocaleString('es-VE')}
                      </td>
                      <td>
                        <span className="dp-badge dp-badge--navy">{log.eventType}</span>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <span style={{ color: 'var(--dp-muted)' }}>{log.entitySchema}.</span>
                        {log.entityTable}
                      </td>
                      <td>
                        <code style={{ fontSize: 11, color: 'var(--dp-orange)', background: 'rgba(253,118,26,0.1)', padding: '2px 6px', borderRadius: 4 }}>
                          {log.entityId ?? '—'}
                        </code>
                      </td>
                      <td style={{ fontSize: 13 }}>{log.actorLogin ?? log.actorUserId ?? '—'}</td>
                      <td style={{ fontSize: 11, color: 'var(--dp-muted)', fontFamily: 'monospace' }}>
                        {log.ipAddress ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
