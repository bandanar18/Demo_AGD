import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useProvider, useVerifyProvider, useProviderVerifications, useUpsertProviderProfile } from '../providers.hooks';
import { ProviderStatusBadge, ProviderTypeBadge } from '../../companies/components/StatusBadges';

const VERIFY_ACTIONS = [
  { value: 'verified',    label: 'Verificar / Aprobar', cls: 'dp-btn--primary'      },
  { value: 'rejected',    label: 'Rechazar',            cls: 'dp-btn--danger-ghost' },
  { value: 'suspended',   label: 'Suspender',           cls: 'dp-btn--danger-ghost' },
  { value: 'reactivated', label: 'Reactivar',           cls: 'dp-btn--ghost'        },
] as const;

const ACTION_CLS: Record<string, string> = {
  verified:    'dp-badge--success',
  rejected:    'dp-badge--error',
  suspended:   'dp-badge--warning',
  reactivated: 'dp-badge--info',
};

export function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: provider, isLoading, error } = useProvider(id!);
  const { data: verifications }              = useProviderVerifications(id!);
  const verifyMutation  = useVerifyProvider(id!);
  const profileMutation = useUpsertProviderProfile(id!);

  const [showVerifyModal, setShowVerifyModal]   = useState(false);
  const [verifyAction, setVerifyAction]         = useState<'verified' | 'rejected' | 'suspended' | 'reactivated'>('verified');
  const [verifyNotes, setVerifyNotes]           = useState('');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm]           = useState({ headline: '', description: '', published: false });

  if (isLoading) return <div className="dp-page"><div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando proveedor…</p></div></div>;
  if (error || !provider) return <div className="dp-page"><div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Proveedor no encontrado</span></div></div>;

  const handleVerify = async () => {
    try {
      await verifyMutation.mutateAsync({ action: verifyAction, notes: verifyNotes });
      setShowVerifyModal(false);
    } catch { /* handled */ }
  };

  const handleProfile = async () => {
    try {
      await profileMutation.mutateAsync({
        headline: profileForm.headline || null,
        description: profileForm.description || null,
        published: profileForm.published,
      });
      setShowProfileModal(false);
    } catch { /* handled */ }
  };

  return (
    <div className="dp-page">
      {/* Verify modal */}
      {showVerifyModal && (
        <div className="dp-modal-overlay">
          <div className="dp-modal">
            <h3 className="dp-modal-title">Verificar Proveedor</h3>
            <p className="dp-modal-sub">{provider.legalName}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {VERIFY_ACTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`dp-btn dp-btn--sm ${verifyAction === opt.value ? opt.cls : 'dp-btn--ghost'}`}
                  onClick={() => setVerifyAction(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="dp-form-group" style={{ marginBottom: 16 }}>
              <label className="dp-label">Notas / Justificación</label>
              <textarea
                className="dp-input"
                style={{ minHeight: 80, paddingTop: 10, resize: 'vertical' }}
                placeholder="Motivo de la decisión…"
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
              />
            </div>
            <div className="dp-modal-actions">
              <button className="dp-btn dp-btn--ghost" onClick={() => setShowVerifyModal(false)} type="button">Cancelar</button>
              <button className="dp-btn dp-btn--primary" onClick={handleVerify} disabled={verifyMutation.isPending} type="button">
                {verifyMutation.isPending ? 'Guardando…' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile modal */}
      {showProfileModal && (
        <div className="dp-modal-overlay">
          <div className="dp-modal">
            <h3 className="dp-modal-title">Editar Perfil Público</h3>
            <div className="dp-form-group" style={{ marginBottom: 12 }}>
              <label className="dp-label">Título / Headline</label>
              <input type="text" className="dp-input" placeholder="Almacén líder en Puerto Cabello…"
                value={profileForm.headline} onChange={(e) => setProfileForm((f) => ({ ...f, headline: e.target.value }))} />
            </div>
            <div className="dp-form-group" style={{ marginBottom: 12 }}>
              <label className="dp-label">Descripción</label>
              <textarea className="dp-input" style={{ minHeight: 100, paddingTop: 10, resize: 'vertical' }}
                placeholder="Descripción del servicio…"
                value={profileForm.description} onChange={(e) => setProfileForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16, cursor: 'pointer', fontSize: 14 }}>
              <input type="checkbox" checked={profileForm.published}
                onChange={(e) => setProfileForm((f) => ({ ...f, published: e.target.checked }))} />
              Publicar en directorio
            </label>
            <div className="dp-modal-actions">
              <button className="dp-btn dp-btn--ghost" onClick={() => setShowProfileModal(false)} type="button">Cancelar</button>
              <button className="dp-btn dp-btn--primary" onClick={handleProfile} disabled={profileMutation.isPending} type="button">
                {profileMutation.isPending ? 'Guardando…' : 'Guardar perfil'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Back button */}
      <button className="dp-btn dp-btn--link" onClick={() => navigate('/providers')} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← Volver a proveedores
      </button>

      {/* Header */}
      <div className="dp-header">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: 16, flexShrink: 0,
            background: 'linear-gradient(135deg, var(--dp-navy), #3b5fc0)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontWeight: 800, color: '#fff',
          }}>
            {provider.legalName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: 'var(--dp-navy)' }}>{provider.legalName}</h1>
            {provider.tradeName && <div style={{ color: 'var(--dp-muted)', fontSize: 14, marginTop: 2 }}>{provider.tradeName}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <ProviderStatusBadge status={provider.status} />
              <ProviderTypeBadge type={provider.providerType} />
              <code style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--dp-muted)' }}>/{provider.slug}</code>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setShowProfileModal(true)} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>edit</span> Perfil
          </button>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => navigate(`/providers/${id}/profile`)} type="button">
            Perfil especializado
          </button>
          <button className="dp-btn dp-btn--primary dp-btn--sm" onClick={() => setShowVerifyModal(true)} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>verified_user</span> Verificar
          </button>
        </div>
      </div>

      {/* Info grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div className="dp-card">
          <p className="dp-overline" style={{ marginBottom: 12 }}>Datos Generales</p>
          <dl style={{ display: 'grid', gridTemplateColumns: '100px 1fr', rowGap: 8, columnGap: 12, margin: 0, fontSize: 14 }}>
            <dt style={{ color: 'var(--dp-muted)' }}>ID</dt>
            <dd style={{ margin: 0, fontFamily: 'monospace', fontSize: 12 }}>{provider.id}</dd>
            <dt style={{ color: 'var(--dp-muted)' }}>UUID</dt>
            <dd style={{ margin: 0, fontFamily: 'monospace', fontSize: 12 }}>{provider.uuid.slice(0, 8)}…</dd>
            <dt style={{ color: 'var(--dp-muted)' }}>RIF / NIT</dt>
            <dd style={{ margin: 0 }}>{provider.taxId ?? '—'}</dd>
            <dt style={{ color: 'var(--dp-muted)' }}>Rating</dt>
            <dd style={{ margin: 0 }}>{'★'.repeat(Math.round(Number(provider.ratingAverage)))} ({provider.ratingCount})</dd>
            <dt style={{ color: 'var(--dp-muted)' }}>Creado</dt>
            <dd style={{ margin: 0, fontSize: 12 }}>{new Date(provider.createdAt).toLocaleDateString('es-VE')}</dd>
          </dl>
        </div>

        {provider.profile && (
          <div className="dp-card">
            <p className="dp-overline" style={{ marginBottom: 12 }}>Perfil Público</p>
            <dl style={{ display: 'grid', gridTemplateColumns: '100px 1fr', rowGap: 8, columnGap: 12, margin: 0, fontSize: 14 }}>
              <dt style={{ color: 'var(--dp-muted)' }}>Titular</dt>
              <dd style={{ margin: 0 }}>{provider.profile.headline ?? '—'}</dd>
              <dt style={{ color: 'var(--dp-muted)' }}>Publicado</dt>
              <dd style={{ margin: 0 }}>
                <span className={`dp-badge ${provider.profile.published ? 'dp-badge--success' : 'dp-badge--neutral'}`}>
                  {provider.profile.published ? 'Sí' : 'No'}
                </span>
              </dd>
              <dt style={{ color: 'var(--dp-muted)' }}>Tags</dt>
              <dd style={{ margin: 0, fontSize: 12 }}>{provider.profile.tags.join(', ') || '—'}</dd>
            </dl>
            {provider.profile.description && (
              <p style={{ fontSize: 13, color: 'var(--dp-muted)', marginTop: 12, lineHeight: 1.6 }}>
                {provider.profile.description.slice(0, 200)}
                {provider.profile.description.length > 200 ? '…' : ''}
              </p>
            )}
          </div>
        )}

        {verifications && verifications.length > 0 && (
          <div className="dp-card">
            <p className="dp-overline" style={{ marginBottom: 12 }}>Historial de Verificación</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {verifications.slice(0, 5).map((v) => (
                <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--dp-border)' }}>
                  <div>
                    <span className={`dp-badge ${ACTION_CLS[v.action] ?? 'dp-badge--neutral'}`}>{v.action}</span>
                    {v.notes && <span style={{ fontSize: 12, color: 'var(--dp-muted)', marginLeft: 8 }}>{v.notes}</span>}
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--dp-muted)', flexShrink: 0 }}>
                    {v.reviewedAt ? new Date(v.reviewedAt).toLocaleDateString('es-VE') : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
