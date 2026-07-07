import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCompany, useVerifyCompany, useCompanyMembers, useInviteMember, useRemoveMember } from '../companies.hooks';
import { CompanyStatusBadge, RoleScopeBadge } from '../components/StatusBadges';

const ROLE_SCOPES = ['admin', 'operator', 'approver', 'financial', 'viewer', 'customs_agent', 'driver', 'dispatcher'];

const VERIFY_ACTIONS = [
  { value: 'approve',    label: 'Aprobar',    cls: 'dp-btn--primary'      },
  { value: 'reject',     label: 'Rechazar',   cls: 'dp-btn--danger-ghost' },
  { value: 'suspend',    label: 'Suspender',  cls: 'dp-btn--danger-ghost' },
  { value: 'reactivate', label: 'Reactivar',  cls: 'dp-btn--ghost'        },
] as const;

export function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: company, isLoading, error } = useCompany(id!);
  const { data: members }  = useCompanyMembers(id!);
  const verifyMutation     = useVerifyCompany(id!);
  const inviteMutation     = useInviteMember(id!);
  const removeMutation     = useRemoveMember(id!);

  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyAction, setVerifyAction]       = useState<'approve' | 'reject' | 'suspend' | 'reactivate'>('approve');
  const [verifyNotes, setVerifyNotes]         = useState('');

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail]         = useState('');
  const [inviteRole, setInviteRole]           = useState('operator');

  if (isLoading) return <div className="dp-page"><div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando empresa…</p></div></div>;
  if (error || !company) return <div className="dp-page"><div className="dp-alert dp-alert--error"><span className="material-symbols-outlined">error</span><span>Empresa no encontrada</span></div></div>;

  const handleVerify = async () => {
    try {
      await verifyMutation.mutateAsync({ action: verifyAction, notes: verifyNotes });
      setShowVerifyModal(false); setVerifyNotes('');
    } catch { /* handled */ }
  };

  const handleInvite = async () => {
    if (!inviteEmail) return;
    try {
      await inviteMutation.mutateAsync({ invitee_email: inviteEmail, role_scope: inviteRole });
      setShowInviteModal(false); setInviteEmail('');
    } catch { /* handled */ }
  };

  return (
    <div className="dp-page">
      {/* Verify modal */}
      {showVerifyModal && (
        <div className="dp-modal-overlay">
          <div className="dp-modal">
            <h3 className="dp-modal-title">Verificar Empresa</h3>
            <p className="dp-modal-sub">{company.name}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {VERIFY_ACTIONS.map((opt) => (
                <button key={opt.value} type="button"
                  className={`dp-btn dp-btn--sm ${verifyAction === opt.value ? opt.cls : 'dp-btn--ghost'}`}
                  onClick={() => setVerifyAction(opt.value)}>
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="dp-form-group" style={{ marginBottom: 16 }}>
              <label className="dp-label">Notas (opcional)</label>
              <textarea className="dp-input" style={{ minHeight: 80, paddingTop: 10, resize: 'vertical' }}
                placeholder="Motivo de la decisión…" value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)} />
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

      {/* Invite modal */}
      {showInviteModal && (
        <div className="dp-modal-overlay">
          <div className="dp-modal">
            <h3 className="dp-modal-title">Invitar Miembro</h3>
            <div className="dp-form-group" style={{ marginBottom: 12 }}>
              <label className="dp-label">Email del invitado</label>
              <input type="email" className="dp-input" placeholder="usuario@empresa.com"
                value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
            </div>
            <div className="dp-form-group" style={{ marginBottom: 16 }}>
              <label className="dp-label">Rol</label>
              <select className="dp-select" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                {ROLE_SCOPES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="dp-modal-actions">
              <button className="dp-btn dp-btn--ghost" onClick={() => setShowInviteModal(false)} type="button">Cancelar</button>
              <button className="dp-btn dp-btn--primary" onClick={handleInvite} disabled={inviteMutation.isPending} type="button">
                {inviteMutation.isPending ? 'Enviando…' : 'Enviar invitación'}
              </button>
            </div>
          </div>
        </div>
      )}

      <button className="dp-btn dp-btn--link" onClick={() => navigate('/companies')} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← Volver a empresas
      </button>

      {/* Header */}
      <div className="dp-header">
        <div className="dp-header-left">
          <h1 className="dp-title">{company.name}</h1>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
            <CompanyStatusBadge active={company.active} />
            {company.vat && <code style={{ fontSize: 12, color: 'var(--dp-muted)', background: 'rgba(0,35,111,0.06)', padding: '2px 8px', borderRadius: 4 }}>{company.vat}</code>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => navigate(`/companies/${id}/members`)} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>group</span> Miembros
          </button>
          <button className="dp-btn dp-btn--primary dp-btn--sm" onClick={() => setShowVerifyModal(true)} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>verified</span> Verificar
          </button>
        </div>
      </div>

      {/* Info cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        {[
          {
            title: 'Información de contacto',
            fields: [
              { label: 'Email',     val: company.email   ?? '—' },
              { label: 'Teléfono', val: company.phone   ?? '—' },
              { label: 'Móvil',    val: company.mobile  ?? '—' },
              { label: 'Web',      val: company.website ?? '—' },
            ],
          },
          {
            title: 'Dirección',
            fields: [
              { label: 'Dirección', val: company.street      ?? '—' },
              { label: 'Ciudad',    val: company.city         ?? '—' },
              { label: 'Estado',    val: company.stateName    ?? '—' },
              { label: 'País',      val: company.countryCode  ?? '—' },
            ],
          },
          {
            title: 'Datos del sistema',
            fields: [
              { label: 'ID',          val: String(company.id), mono: true },
              { label: 'Creada',      val: new Date(company.createdAt).toLocaleString('es-VE') },
              { label: 'Actualizada', val: new Date(company.updatedAt).toLocaleString('es-VE') },
            ],
          },
        ].map(({ title, fields }) => (
          <div key={title} className="dp-card">
            <p className="dp-overline" style={{ marginBottom: 12 }}>{title}</p>
            <dl style={{ display: 'grid', gridTemplateColumns: '100px 1fr', rowGap: 8, columnGap: 12, margin: 0, fontSize: 14 }}>
              {fields.map(({ label, val, mono }: any) => (
                <>
                  <dt key={`${label}-dt`} style={{ color: 'var(--dp-muted)' }}>{label}</dt>
                  <dd key={`${label}-dd`} style={{ margin: 0, fontFamily: mono ? 'monospace' : undefined, fontSize: mono ? 12 : undefined }}>{val}</dd>
                </>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {/* Members */}
      {members && members.length > 0 && (
        <div className="dp-card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <p className="dp-overline" style={{ margin: 0 }}>Miembros ({members.length})</p>
            <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setShowInviteModal(true)} type="button">
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>person_add</span> Invitar
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {members.slice(0, 5).map((m) => (
              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--dp-border)' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', background: 'var(--dp-navy)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0,
                  }}>
                    {m.userId.slice(-2).toUpperCase()}
                  </div>
                  <span style={{ fontSize: 14 }}>Usuario #{m.userId}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <RoleScopeBadge scope={m.roleScope} />
                  {m.status !== 'active' && <span className="dp-badge dp-badge--neutral">{m.status}</span>}
                  <button className="dp-btn dp-btn--danger-ghost dp-btn--sm" onClick={() => removeMutation.mutate(m.userId)} type="button">✕</button>
                </div>
              </div>
            ))}
            {members.length > 5 && (
              <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => navigate(`/companies/${id}/members`)} type="button">
                Ver todos ({members.length}) →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
