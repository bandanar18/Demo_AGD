import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/auth/auth.store';
import { authApi } from './auth.api';
import { registerSchema } from './auth.schemas';

export function RegisterPage() {
  const navigate   = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  const [form, setForm]           = useState({ login: '', password: '', name: '', vat: '', phone: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      setSession({ accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in });
      navigate('/dashboard', { replace: true });
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setServerError(err.response?.data?.message ?? 'No se pudo registrar el usuario');
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[i.path.join('.')] = i.message; });
      setFieldErrors(errs);
      return;
    }
    mutation.mutate(parsed.data);
  };

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24, background: 'var(--dp-surface)' }}>
      <form onSubmit={onSubmit} style={{ width: '100%', maxWidth: 420, background: '#fff', border: '1px solid var(--dp-border)', borderRadius: 16, padding: 36, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 4px 32px rgba(0,35,111,0.08)' }}>

        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--dp-navy)', letterSpacing: '-0.03em', marginBottom: 4 }}>AGD</div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--dp-text)' }}>Crear cuenta</h1>
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="reg-email">Email</label>
          <input id="reg-email" type="email" className="dp-input" value={form.login} onChange={update('login')} required />
          {fieldErrors.login && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{fieldErrors.login}</span>}
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="reg-password">Contraseña (mín 12)</label>
          <input id="reg-password" type="password" className="dp-input" value={form.password} onChange={update('password')} required />
          {fieldErrors.password && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{fieldErrors.password}</span>}
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="reg-name">Nombre</label>
          <input id="reg-name" className="dp-input" value={form.name} onChange={update('name')} required />
          {fieldErrors.name && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{fieldErrors.name}</span>}
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="reg-vat">RIF / VAT (opcional)</label>
          <input id="reg-vat" className="dp-input" value={form.vat} onChange={update('vat')} />
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="reg-phone">Teléfono (opcional)</label>
          <input id="reg-phone" className="dp-input" value={form.phone} onChange={update('phone')} />
        </div>

        {serverError && (
          <div className="dp-alert dp-alert--error">
            <span className="material-symbols-outlined">error</span><span>{serverError}</span>
          </div>
        )}

        <button type="submit" className="dp-btn dp-btn--orange" disabled={mutation.isPending} style={{ width: '100%', justifyContent: 'center', padding: '13px 16px', fontSize: 15, marginTop: 4 }}>
          {mutation.isPending ? 'Creando…' : 'Crear cuenta'}
        </button>

        <p style={{ fontSize: 13, color: 'var(--dp-muted)', textAlign: 'center', margin: 0 }}>
          ¿Ya tienes cuenta? <Link to="/login" style={{ color: 'var(--dp-navy)', fontWeight: 600 }}>Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}
