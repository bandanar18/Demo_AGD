import { FormEvent, useMemo, useState } from 'react';
import {
  useCreateApplication,
  useMyApplications,
  useProfileRequirements,
  useSubmitApplication,
  useUploadApplicationDocument,
} from './userApplications.hooks';
import type { ApplicationProfileKey, UserApplication } from './userApplications.api';

const PROFILES: Array<{ key: ApplicationProfileKey; label: string }> = [
  { key: 'importer_exporter', label: 'Importador / Exportador' },
  { key: 'customs_agent', label: 'Agente de Aduanas' },
  { key: 'carrier', label: 'Transportista' },
  { key: 'agd_operator', label: 'Operador AGD' },
  { key: 'port_operator', label: 'Operador Portuario' },
  { key: 'authorized_consultant', label: 'Consultor Autorizado' },
  { key: 'legal_representative', label: 'Representante Legal' },
];

const STATUS_LABEL: Record<string, string> = {
  draft: 'Borrador',
  submitted: 'Enviada',
  under_review: 'En revisión',
  needs_correction: 'Requiere corrección',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  active: 'Activa',
  suspended: 'Suspendida',
};

function ApplicationCard({ app }: { app: UserApplication }) {
  const { data: requirements = [] } = useProfileRequirements(app.requestedProfile);
  const upload = useUploadApplicationDocument();
  const submit = useSubmitApplication();
  const uploaded = useMemo(() => new Set(app.documents.map((doc) => doc.documentType)), [app.documents]);
  const canUpload = ['draft', 'needs_correction', 'submitted', 'under_review'].includes(app.status);
  const canSubmit = ['draft', 'needs_correction'].includes(app.status);

  return (
    <div className="dp-card">
      <div className="dp-card-header">
        <div>
          <h3 className="dp-card-title" style={{ marginBottom: 4 }}>{app.companyName}</h3>
          <p className="dp-kpi-sub">{PROFILES.find((profile) => profile.key === app.requestedProfile)?.label ?? app.requestedProfile}</p>
        </div>
        <span className={`dp-badge ${app.status === 'approved' || app.status === 'active' ? 'dp-badge--success' : app.status === 'rejected' ? 'dp-badge--error' : 'dp-badge--warning'}`}>
          {STATUS_LABEL[app.status] ?? app.status}
        </span>
      </div>
      {app.rejectionReason && <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>{app.rejectionReason}</span></div>}
      <div style={{ display: 'grid', gap: 10 }}>
        {requirements.map((req) => {
          const existing = app.documents.find((doc) => doc.documentType === req.documentType);
          return (
            <div key={req.documentType} className="dp-list-row" style={{ cursor: 'default' }}>
              <span className={`dp-icon-circle ${uploaded.has(req.documentType) ? 'dp-icon-circle--success' : 'dp-icon-circle--navy'}`}>
                <span className="material-symbols-outlined">description</span>
              </span>
              <div className="dp-list-row__body">
                <div className="dp-list-row__title">{req.label}{req.required ? ' *' : ''}</div>
                <div className="dp-list-row__meta">{existing ? `${existing.originalName ?? 'Documento'} · ${existing.status}` : 'Pendiente'}</div>
              </div>
              {canUpload && (
                <label className="dp-btn dp-btn--ghost dp-btn--sm" style={{ cursor: 'pointer' }}>
                  Subir
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" style={{ display: 'none' }} onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) upload.mutate({ id: app.id, file, documentType: req.documentType, label: req.label });
                  }} />
                </label>
              )}
            </div>
          );
        })}
      </div>
      {canSubmit && (
        <button type="button" className="dp-btn dp-btn--orange" onClick={() => submit.mutate(app.id)} disabled={submit.isPending} style={{ alignSelf: 'flex-end' }}>
          {submit.isPending ? 'Enviando...' : 'Enviar a revisión'}
        </button>
      )}
    </div>
  );
}

export function UserApplicationsPage() {
  const { data: applications = [], isLoading } = useMyApplications();
  const create = useCreateApplication();
  const [form, setForm] = useState({ requestedProfile: 'carrier' as ApplicationProfileKey, companyName: '', rif: '', contactEmail: '', contactPhone: '', notes: '' });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate({
      requestedProfile: form.requestedProfile,
      companyName: form.companyName,
      rif: form.rif || undefined,
      contactEmail: form.contactEmail || undefined,
      contactPhone: form.contactPhone || undefined,
      notes: form.notes || undefined,
    }, { onSuccess: () => setForm({ ...form, companyName: '', rif: '', contactEmail: '', contactPhone: '', notes: '' }) });
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Habilitación institucional</span>
          <h1 className="dp-title">Mis solicitudes de perfil</h1>
          <p className="dp-sub">Solicita acceso formal como transportista, agente, AGD, operador portuario o consultor.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-layout-2">
        <form className="dp-card" onSubmit={onSubmit}>
          <h2 className="dp-card-title"><span className="material-symbols-outlined">assignment_add</span>Nueva solicitud</h2>
          <label className="dp-form-group"><span className="dp-label">Perfil solicitado</span><select className="dp-select" value={form.requestedProfile} onChange={(e) => setForm({ ...form, requestedProfile: e.target.value as ApplicationProfileKey })}>{PROFILES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></label>
          <label className="dp-form-group"><span className="dp-label">Razón social</span><input className="dp-input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required /></label>
          <label className="dp-form-group"><span className="dp-label">RIF</span><input className="dp-input" value={form.rif} onChange={(e) => setForm({ ...form, rif: e.target.value })} /></label>
          <label className="dp-form-group"><span className="dp-label">Email de contacto</span><input className="dp-input" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></label>
          <label className="dp-form-group"><span className="dp-label">Teléfono</span><input className="dp-input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></label>
          <label className="dp-form-group"><span className="dp-label">Notas</span><textarea className="dp-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={4} /></label>
          <button type="submit" className="dp-btn dp-btn--orange" disabled={create.isPending}>{create.isPending ? 'Creando...' : 'Crear solicitud'}</button>
        </form>

        <div className="dp-stack">
          {isLoading ? <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando solicitudes...</p></div> : applications.length === 0 ? <div className="dp-empty"><span className="material-symbols-outlined">assignment</span><h3>Sin solicitudes</h3><p>Crea una solicitud para iniciar tu habilitación.</p></div> : applications.map((app) => <ApplicationCard key={app.id} app={app} />)}
        </div>
      </div>
    </div>
  );
}
