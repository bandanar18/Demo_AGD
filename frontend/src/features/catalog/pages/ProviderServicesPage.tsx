import { useNavigate } from 'react-router-dom';
import { useServices, useUpdateService } from '../catalog.hooks';
import { useAuthStore } from '@/lib/auth/auth.store';
import type { LogisticsService } from '../catalog.api';

const STATUS_CLS: Record<string, string> = {
  published: 'dp-badge--success',
  draft:     'dp-badge--neutral',
};

const STATUS_LABELS: Record<string, string> = {
  published: 'Publicado',
  draft:     'Borrador',
};

function ServiceCard({ service }: { service: LogisticsService }) {
  const navigate  = useNavigate();
  const updateSvc = useUpdateService();
  const statusKey = service.published ? 'published' : 'draft';
  const rateCount = service.rates?.length ?? 0;
  const reqCount  = service.requirements?.length ?? 0;
  const slaText   = service.slaMinutes ? `SLA ${service.slaMinutes} min` : null;
  const isCarrier = service.provider?.providerType === 'carrier' || service.serviceScope?.providerType === 'carrier';

  const handleTogglePublish = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateSvc.mutate({ id: service.id, data: { published: !service.published } });
  };

  return (
    <div className="dp-card" style={{ gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className={`dp-badge ${STATUS_CLS[statusKey]}`}>
          {STATUS_LABELS[statusKey]}
        </span>
        {service.published && (
          <a
            href={`/marketplace/services/${service.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{ fontSize: 12, color: 'var(--dp-orange)', textDecoration: 'none', fontWeight: 600 }}
          >
            Ver en marketplace ↗
          </a>
        )}
      </div>

      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)' }}>{service.name}</h3>

      {service.category && (
        <span className="dp-badge dp-badge--info">{service.category.name}</span>
      )}

      <p style={{ margin: 0, fontSize: 13, color: 'var(--dp-muted)', lineHeight: 1.5, flex: 1 }}>
        {service.description
          ? service.description.length > 120
            ? service.description.slice(0, 120) + '…'
            : service.description
          : <em>Sin descripción</em>
        }
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {rateCount > 0 && <span className="dp-badge dp-badge--navy">{rateCount} tarifa{rateCount > 1 ? 's' : ''}</span>}
        {reqCount  > 0 && <span className="dp-badge dp-badge--warning">{reqCount} req.</span>}
        {slaText        && <span className="dp-badge dp-badge--info">{slaText}</span>}
        {isCarrier      && <span className="dp-badge dp-badge--info">Transportista</span>}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <button
          className={`dp-btn dp-btn--sm ${service.published ? 'dp-btn--danger-ghost' : 'dp-btn--primary'}`}
          onClick={handleTogglePublish}
          disabled={updateSvc.isPending}
          type="button"
        >
          {service.published ? 'Despublicar' : 'Publicar'}
        </button>
        <button
          className="dp-btn dp-btn--ghost dp-btn--sm"
          onClick={() => navigate(`/dashboard/services/${service.id}/edit`)}
          type="button"
        >
          Editar
        </button>
      </div>
    </div>
  );
}

export function ProviderServicesPage() {
  const navigate   = useNavigate();
  const { user }   = useAuthStore();
  const providerId = String(user?.partner_id || '');

  const { data: servicesData, isLoading } = useServices({ providerId, publishedOnly: false });

  const published = servicesData?.data.filter((s) => s.published).length ?? 0;
  const drafts    = servicesData?.data.filter((s) => !s.published).length ?? 0;

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Catálogo de Servicios</span>
          <h1 className="dp-title">Mis Servicios</h1>
          <p className="dp-sub">Gestiona tu catálogo de servicios logísticos en el marketplace AGD.</p>
          <div className="dp-divider" />
        </div>
        <button className="dp-btn dp-btn--orange" onClick={() => navigate('/dashboard/services/new')} type="button">
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          Publicar Servicio
        </button>
      </div>

      {servicesData && (
        <div className="dp-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
          <div className="dp-kpi-card">
            <div className="dp-kpi-label">Total</div>
            <div className="dp-kpi-value">{servicesData.data.length}</div>
          </div>
          <div className="dp-kpi-card dp-kpi-card--success">
            <div className="dp-kpi-label">Publicados</div>
            <div className="dp-kpi-value dp-kpi-value--success">{published}</div>
          </div>
          <div className="dp-kpi-card">
            <div className="dp-kpi-label">Borradores</div>
            <div className="dp-kpi-value">{drafts}</div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando tus servicios…</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {servicesData?.data.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}

          {!servicesData?.data.length && (
            <div className="dp-empty" style={{ gridColumn: '1 / -1', minHeight: 280 }}>
              <span className="material-symbols-outlined">inventory</span>
              <h3>Aún no tienes servicios registrados</h3>
              <p>Crea tu primer servicio y empieza a recibir solicitudes en el marketplace.</p>
              <button className="dp-btn dp-btn--orange" onClick={() => navigate('/dashboard/services/new')} type="button">
                Publicar mi primer servicio
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
