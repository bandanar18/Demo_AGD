import { useTransportTracking } from '../tos.hooks';

const STATUS_CLS: Record<string, string> = {
  pending:    'dp-badge--neutral',
  assigned:   'dp-badge--info',
  dispatched: 'dp-badge--info',
  in_transit: 'dp-badge--warning',
  arrived:    'dp-badge--success',
  delayed:    'dp-badge--error',
  completed:  'dp-badge--success',
};

const DOT_COLOR: Record<string, string> = {
  pending:    'var(--dp-muted)',
  assigned:   '#3b82f6',
  dispatched: '#3b82f6',
  in_transit: 'var(--dp-warning)',
  arrived:    'var(--dp-success)',
  delayed:    'var(--dp-error)',
  completed:  'var(--dp-success)',
};

const STATUS_LABELS: Record<string, string> = {
  pending:    'Pendiente',
  assigned:   'Unidad Asignada',
  dispatched: 'Despachado',
  in_transit: 'En Tránsito',
  arrived:    'En Destino (Gate)',
  delayed:    'Retrasado',
  completed:  'Descarga Completada',
};

export function TransportTrackingTimeline({ orderId }: { orderId: number }) {
  const { data: tracking = [], isLoading } = useTransportTracking(orderId);

  if (isLoading)
    return <div className="dp-loading" style={{ padding: 24 }}><div className="dp-loading-spinner" /><p>Cargando rastreo…</p></div>;

  if (tracking.length === 0) {
    return (
      <div className="dp-empty" style={{ minHeight: 120 }}>
        <span className="material-symbols-outlined">timeline</span>
        <h3>Sin eventos de rastreo</h3>
      </div>
    );
  }

  const latestStatus = tracking[tracking.length - 1]?.status;

  return (
    <div className="dp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <p className="dp-overline" style={{ margin: 0 }}>Rastreo de Transporte</p>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--dp-muted)' }}>GPS y check-ins en tiempo real</p>
        </div>
        <span className={`dp-badge ${STATUS_CLS[latestStatus] ?? 'dp-badge--neutral'}`}>
          {STATUS_LABELS[latestStatus] ?? latestStatus}
        </span>
      </div>

      <div className="dp-timeline">
        {tracking.slice().reverse().map((event, index) => {
          const dotColor = DOT_COLOR[event.status] ?? 'var(--dp-muted)';
          const isFirst  = index === 0;
          return (
            <div key={event.id} className="dp-tl-item">
              <div style={{
                width: 12, height: 12, borderRadius: '50%', flexShrink: 0, marginTop: 4,
                background: isFirst ? dotColor : 'transparent',
                border: `2px solid ${dotColor}`,
              }} />
              <div className="dp-tl-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: dotColor }}>{STATUS_LABELS[event.status] ?? event.status}</span>
                  <span style={{ fontSize: 11, color: 'var(--dp-muted)' }}>{new Date(event.eventAt).toLocaleString('es-VE')}</span>
                </div>
                {event.notes && <div className="dp-tl-text">{event.notes}</div>}
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                  {event.source && (
                    <span style={{ fontSize: 11, color: 'var(--dp-muted)', background: 'var(--dp-surface)', padding: '2px 6px', borderRadius: 4, border: '1px solid var(--dp-border)' }}>
                      Fuente: {event.source}
                    </span>
                  )}
                  {event.speedKph && Number(event.speedKph) > 0 && (
                    <span style={{ fontSize: 11, color: 'var(--dp-warning)', background: 'rgba(253,118,26,0.08)', padding: '2px 6px', borderRadius: 4 }}>
                      {event.speedKph} km/h
                    </span>
                  )}
                  {event.latitude && event.longitude && (
                    <a href={`https://maps.google.com/?q=${event.latitude},${event.longitude}`}
                      target="_blank" rel="noreferrer"
                      style={{ fontSize: 11, color: 'var(--dp-navy)', fontWeight: 600, textDecoration: 'none' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 12, verticalAlign: 'middle' }}>location_on</span> Ver en mapa
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
