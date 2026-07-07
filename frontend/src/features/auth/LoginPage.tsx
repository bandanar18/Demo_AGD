import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/auth/auth.store';
import { authApi } from './auth.api';
import { loginSchema } from './auth.schemas';

export function LoginPage() {
  const navigate   = useNavigate();
  const location   = useLocation();
  const setSession = useAuthStore((s) => s.setSession);

  const [login, setLogin]         = useState('');
  const [password, setPassword]   = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setSession({ accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in });
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/dashboard';
      navigate(from, { replace: true });
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setServerError(err.response?.data?.message ?? 'Error de autenticación');
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});
    const parsed = loginSchema.safeParse({ login, password });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[i.path.join('.')] = i.message; });
      setFieldErrors(errs);
      return;
    }
    mutation.mutate(parsed.data);
  };

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24, background: 'var(--dp-surface)' }}>
      <form onSubmit={onSubmit} style={{ width: '100%', maxWidth: 380, background: '#fff', border: '1px solid var(--dp-border)', borderRadius: 16, padding: 36, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 4px 32px rgba(0,35,111,0.08)' }}>

        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--dp-navy)', letterSpacing: '-0.03em', marginBottom: 4 }}>AGD</div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--dp-text)' }}>Iniciar sesión</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--dp-muted)', fontSize: 13 }}>Marketplace Logístico bajo gobernanza SIDUNEA</p>
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="auth-login">Email</label>
          <input id="auth-login" type="email" className="dp-input" value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" required />
          {fieldErrors.login && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{fieldErrors.login}</span>}
        </div>

        <div className="dp-form-group">
          <label className="dp-label" htmlFor="auth-password">Contraseña</label>
          <input id="auth-password" type="password" className="dp-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          {fieldErrors.password && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{fieldErrors.password}</span>}
        </div>

        {serverError && (
          <div className="dp-alert dp-alert--error">
            <span className="material-symbols-outlined">error</span><span>{serverError}</span>
          </div>
        )}

        <button type="submit" className="dp-btn dp-btn--orange" disabled={mutation.isPending} style={{ width: '100%', justifyContent: 'center', padding: '13px 16px', fontSize: 15 }}>
          {mutation.isPending ? 'Ingresando…' : 'Ingresar'}
        </button>

        <p style={{ fontSize: 13, color: 'var(--dp-muted)', textAlign: 'center', margin: 0 }}>
          ¿Sin cuenta? <Link to="/register" style={{ color: 'var(--dp-navy)', fontWeight: 600 }}>Regístrate</Link>
        </p>
      </form>
    </div>
  );
}
