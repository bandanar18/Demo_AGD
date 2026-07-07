import { FormEvent, useState } from 'react';
import { useAuthStore } from '@/lib/auth/auth.store';
import { useCreateMasterDocument, useMasterDocuments, useReviewMasterDocument } from './masterDocuments.hooks';

const DOCUMENT_TYPES = [
  ['rif', 'RIF'],
  ['commercial_invoice', 'Factura comercial'],
  ['packing_list', 'Lista de empaque'],
  ['bl_awb', 'BL / AWB'],
  ['certificate_origin', 'Certificado de origen'],
  ['dua', 'DUA'],
  ['modcar', 'MODCAR'],
  ['modshd', 'MODSHD'],
  ['entry_order', 'Orden de ingreso'],
  ['mobilization_guide', 'Guía de movilización'],
  ['pod', 'Prueba de entrega / POD'],
];

const STATUS_CLS: Record<string, string> = {
  uploaded: 'dp-badge--warning',
  under_review: 'dp-badge--info',
  approved: 'dp-badge--success',
  rejected: 'dp-badge--error',
  expired: 'dp-badge--neutral',
  superseded: 'dp-badge--neutral',
};

function canReview(roles?: string[] | null) {
  return (roles ?? []).some((role) => /admin|superadmin|platform\.|customs\.|agd\.|tos\.|carrier\.|audit\./i.test(role));
}

export function MasterDocumentsPage() {
  const user = useAuthStore((state) => state.user);
  const reviewer = canReview(user?.roles);
  const { data: documents = [], isLoading } = useMasterDocuments();
  const create = useCreateMasterDocument();
  const review = useReviewMasterDocument();
  const [form, setForm] = useState({ documentType: 'rif', title: '', documentNumber: '', issuedAt: '', expiresAt: '', file: null as File | null });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.file) return;
    create.mutate({
      documentType: form.documentType,
      title: form.title,
      documentNumber: form.documentNumber || undefined,
      issuedAt: form.issuedAt || undefined,
      expiresAt: form.expiresAt || undefined,
      file: form.file,
    }, { onSuccess: () => setForm({ documentType: 'rif', title: '', documentNumber: '', issuedAt: '', expiresAt: '', file: null }) });
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Repositorio documental</span>
          <h1 className="dp-title">Documentos maestros</h1>
          <p className="dp-sub">Carga y reutiliza documentos comerciales, aduaneros, AGD, portuarios y de transporte.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-layout-2">
        <form className="dp-card" onSubmit={onSubmit}>
          <h2 className="dp-card-title"><span className="material-symbols-outlined">upload_file</span>Cargar documento</h2>
          <label className="dp-form-group"><span className="dp-label">Tipo</span><select className="dp-select" value={form.documentType} onChange={(e) => setForm({ ...form, documentType: e.target.value })}>{DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="dp-form-group"><span className="dp-label">Título</span><input className="dp-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label className="dp-form-group"><span className="dp-label">Número / referencia</span><input className="dp-input" value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} /></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label className="dp-form-group"><span className="dp-label">Emitido</span><input className="dp-input" type="date" value={form.issuedAt} onChange={(e) => setForm({ ...form, issuedAt: e.target.value })} /></label>
            <label className="dp-form-group"><span className="dp-label">Vence</span><input className="dp-input" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></label>
          </div>
          <label className="dp-form-group"><span className="dp-label">Archivo</span><input className="dp-input" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setForm({ ...form, file: e.target.files?.[0] ?? null })} required /></label>
          <button className="dp-btn dp-btn--orange" type="submit" disabled={create.isPending}>{create.isPending ? 'Cargando...' : 'Guardar documento'}</button>
        </form>

        <div className="dp-stack">
          {isLoading ? (
            <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando documentos...</p></div>
          ) : documents.length === 0 ? (
            <div className="dp-empty"><span className="material-symbols-outlined">folder_off</span><h3>Sin documentos maestros</h3><p>Carga el primer documento para reutilizarlo en tus operaciones.</p></div>
          ) : documents.map((doc) => (
            <div key={doc.id} className="dp-card">
              <div className="dp-card-header">
                <div>
                  <h3 className="dp-card-title" style={{ marginBottom: 4 }}>{doc.title}</h3>
                  <p className="dp-kpi-sub">{doc.documentType} · {doc.documentNumber || 'sin referencia'} · {doc.originalName}</p>
                </div>
                <span className={`dp-badge ${STATUS_CLS[doc.status] ?? 'dp-badge--neutral'}`}>{doc.status}</span>
              </div>
              {doc.rejectionReason && <div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>{doc.rejectionReason}</span></div>}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {doc.url && <a href={doc.url} target="_blank" rel="noreferrer" className="dp-btn dp-btn--ghost dp-btn--sm">Ver archivo</a>}
                {reviewer && <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" onClick={() => review.mutate({ id: doc.id, payload: { status: 'approved' } })}>Aprobar</button>}
                {reviewer && <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" onClick={() => {
                  const reason = window.prompt('Motivo de rechazo');
                  if (reason) review.mutate({ id: doc.id, payload: { status: 'rejected', rejectionReason: reason } });
                }}>Rechazar</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
