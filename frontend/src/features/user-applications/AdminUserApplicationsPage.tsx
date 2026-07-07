import { useState } from 'react';
import { useAdminApplications, useReviewApplication, useReviewApplicationDocument } from './userApplications.hooks';
import type { UserApplication } from './userApplications.api';

const ACTIONS = [
  { value: 'under_review', label: 'Tomar revisión' },
  { value: 'needs_correction', label: 'Pedir corrección' },
  { value: 'approved', label: 'Aprobar' },
  { value: 'rejected', label: 'Rechazar' },
  { value: 'active', label: 'Activar' },
  { value: 'suspended', label: 'Suspender' },
];

function ApplicationReviewCard({ app }: { app: UserApplication }) {
  const review = useReviewApplication();
  const reviewDoc = useReviewApplicationDocument();
  const [action, setAction] = useState('under_review');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <div>
          <h3 className="dp-card-title" style={{ marginBottom: 4 }}>{app.companyName}</h3>
          <p className="dp-kpi-sub">{app.requestedProfile} · RIF {app.rif || 'N/D'} · {app.contactEmail || 'sin email'}</p>
        </div>
        <span className="dp-badge dp-badge--warning">{app.status}</span>
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        {app.documents.length === 0 ? (
          <div className="dp-empty" style={{ padding: 20, minHeight: 120 }}><span className="material-symbols-outlined">folder_off</span><h3>Sin documentos</h3></div>
        ) : app.documents.map((doc) => (
          <div key={doc.id} className="dp-list-row" style={{ cursor: 'default' }}>
            <span className="dp-icon-circle dp-icon-circle--navy"><span className="material-symbols-outlined">description</span></span>
            <div className="dp-list-row__body">
              <div className="dp-list-row__title">{doc.label}</div>
              <div className="dp-list-row__meta">{doc.originalName} · {doc.status}</div>
            </div>
            {doc.url && <a className="dp-btn dp-btn--ghost dp-btn--sm" href={doc.url} target="_blank" rel="noreferrer">Ver</a>}
            <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" onClick={() => reviewDoc.mutate({ id: app.id, docId: doc.id, payload: { status: 'approved' } })}>Aprobar</button>
            <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" onClick={() => reviewDoc.mutate({ id: app.id, docId: doc.id, payload: { status: 'needs_correction', reviewNotes: 'Requiere corrección' } })}>Corregir</button>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 12, alignItems: 'end' }}>
        <label className="dp-form-group"><span className="dp-label">Acción</span><select className="dp-select" value={action} onChange={(e) => setAction(e.target.value)}>{ACTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="dp-form-group"><span className="dp-label">Notas de revisión</span><input className="dp-input" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      </div>
      {action === 'rejected' && <label className="dp-form-group"><span className="dp-label">Motivo de rechazo</span><input className="dp-input" value={reason} onChange={(e) => setReason(e.target.value)} required /></label>}
      <button className="dp-btn dp-btn--orange" type="button" disabled={review.isPending || (action === 'rejected' && !reason)} onClick={() => review.mutate({ id: app.id, payload: { action, reviewNotes: notes || undefined, rejectionReason: reason || undefined } })} style={{ alignSelf: 'flex-end' }}>
        {review.isPending ? 'Guardando...' : 'Aplicar revisión'}
      </button>
    </div>
  );
}

export function AdminUserApplicationsPage() {
  const { data: applications = [], isLoading } = useAdminApplications();
  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Gestión de usuarios</span>
          <h1 className="dp-title">Solicitudes de habilitación</h1>
          <p className="dp-sub">Revisa documentos, aprueba perfiles y controla el estado institucional de cada cuenta.</p>
          <div className="dp-divider" />
        </div>
        <span className="dp-badge dp-badge--navy">{applications.length} solicitud{applications.length === 1 ? '' : 'es'}</span>
      </div>

      {isLoading ? (
        <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando solicitudes...</p></div>
      ) : applications.length === 0 ? (
        <div className="dp-empty"><span className="material-symbols-outlined">assignment_turned_in</span><h3>Sin solicitudes pendientes</h3></div>
      ) : (
        <div className="dp-stack">{applications.map((app) => <ApplicationReviewCard key={app.id} app={app} />)}</div>
      )}
    </div>
  );
}
