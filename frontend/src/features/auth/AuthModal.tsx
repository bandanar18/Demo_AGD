import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';

import { useAuthStore } from '@/lib/auth/auth.store';
import { authApi } from './auth.api';
import { loginSchema, registerSchema } from './auth.schemas';
import './AuthModal.css';

// Extrae el mensaje legible de un error Axios / NestJS
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractError(err: any, fallback: string): string {
  if (!err.response) return 'No se pudo conectar al servidor. Verifica que el servicio esté activo.';
  const msg = err.response?.data?.message;
  if (typeof msg === 'string') return msg;
  if (Array.isArray(msg) && msg.length > 0) return String(msg[0]);
  return fallback;
}

type ModalMode = 'login' | 'register';

interface Props {
  initialMode?: ModalMode;
  onClose:   () => void;
  onSuccess?: () => void;
}

export function AuthModal({ initialMode = 'login', onClose, onSuccess }: Props) {
  const [mode, setMode] = useState<ModalMode>(initialMode);
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  // Switch mode resets forms
  const switchMode = (next: ModalMode) => {
    setMode(next);
  };

  const handleSuccess = () => {
    onClose();
    if (onSuccess) {
      onSuccess();
    } else {
      navigate('/dashboard', { replace: true });
    }
  };

  return createPortal(
    <div
      className="am-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="am-card">
        <button className="am-close" type="button" onClick={onClose} aria-label="Cerrar">
          <span className="material-symbols-outlined">close</span>
        </button>

        {/* Header */}
        <div className="am-header">
          <span className="am-brand">AGD Logística</span>
          <h2 className="am-title">
            {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </h2>
          <p className="am-sub">Marketplace Logístico · Gobernanza SIDUNEA</p>
        </div>

        {/* Tabs */}
        <div className="am-tabs">
          <button
            className={`am-tab ${mode === 'login' ? 'am-tab--active' : ''}`}
            type="button"
            onClick={() => switchMode('login')}
          >
            Ingresar
          </button>
          <button
            className={`am-tab ${mode === 'register' ? 'am-tab--active' : ''}`}
            type="button"
            onClick={() => switchMode('register')}
          >
            Registro
          </button>
        </div>

        {/* Body */}
        {mode === 'login' ? (
          <LoginForm onSuccess={handleSuccess} onSwitch={() => switchMode('register')} setSession={setSession} />
        ) : (
          <RegisterForm onSuccess={handleSuccess} onSwitch={() => switchMode('login')} setSession={setSession} />
        )}
      </div>
    </div>,
    document.body,
  );
}

// ─── Login form ───────────────────────────────────────────────────────────────

interface FormProps {
  onSuccess: () => void;
  onSwitch: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setSession: (s: any) => void;
}

function LoginForm({ onSuccess, onSwitch, setSession }: FormProps) {
  const [login, setLogin]       = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
      });
      onSuccess();
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (err: any) => {
      setServerError(extractError(err, 'Error de autenticación'));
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
    <form className="am-body" onSubmit={onSubmit} noValidate>
      <div className="am-field">
        <label className="am-label" htmlFor="am-email">Email</label>
        <input
          id="am-email"
          ref={inputRef}
          className={`am-input ${fieldErrors.login ? 'am-input--error' : ''}`}
          type="email"
          autoComplete="username"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          placeholder="correo@empresa.com"
          required
        />
        {fieldErrors.login && <span className="am-field-error">{fieldErrors.login}</span>}
      </div>

      <div className="am-field">
        <label className="am-label" htmlFor="am-password">Contraseña</label>
        <input
          id="am-password"
          className={`am-input ${fieldErrors.password ? 'am-input--error' : ''}`}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••••"
          required
        />
        {fieldErrors.password && <span className="am-field-error">{fieldErrors.password}</span>}
      </div>

      {serverError && <div className="am-server-error">{serverError}</div>}

      <button className="am-submit" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Verificando…' : 'Ingresar'}
      </button>

      <p className="am-switch">
        ¿Sin cuenta?{' '}
        <button className="am-switch-btn" type="button" onClick={onSwitch}>
          Regístrate
        </button>
      </p>
    </form>
  );
}

// ─── Register form ────────────────────────────────────────────────────────────

function RegisterForm({ onSuccess, onSwitch, setSession }: FormProps) {
  const [form, setForm] = useState({ login: '', password: '', name: '', vat: '', phone: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
      });
      onSuccess();
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (err: any) => {
      setServerError(extractError(err, 'No se pudo registrar el usuario'));
    },
  });

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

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

  return (
    <form className="am-body" onSubmit={onSubmit} noValidate>
      <div className="am-field">
        <label className="am-label" htmlFor="am-reg-email">Email</label>
        <input
          id="am-reg-email"
          ref={inputRef}
          className={`am-input ${fieldErrors.login ? 'am-input--error' : ''}`}
          type="email"
          autoComplete="username"
          value={form.login}
          onChange={update('login')}
          placeholder="correo@empresa.com"
          required
        />
        {fieldErrors.login && <span className="am-field-error">{fieldErrors.login}</span>}
      </div>

      <div className="am-field">
        <label className="am-label" htmlFor="am-reg-name">Nombre completo</label>
        <input
          id="am-reg-name"
          className={`am-input ${fieldErrors.name ? 'am-input--error' : ''}`}
          type="text"
          autoComplete="name"
          value={form.name}
          onChange={update('name')}
          placeholder="Juan García"
          required
        />
        {fieldErrors.name && <span className="am-field-error">{fieldErrors.name}</span>}
      </div>

      <div className="am-field">
        <label className="am-label" htmlFor="am-reg-pass">Contraseña (mín. 12 caracteres)</label>
        <input
          id="am-reg-pass"
          className={`am-input ${fieldErrors.password ? 'am-input--error' : ''}`}
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          placeholder="••••••••••••"
          required
        />
        {fieldErrors.password && <span className="am-field-error">{fieldErrors.password}</span>}
      </div>

      <div className="am-divider">Datos de empresa (opcional)</div>

      <div className="am-field">
        <label className="am-label" htmlFor="am-reg-vat">RIF / VAT</label>
        <input
          id="am-reg-vat"
          className="am-input"
          type="text"
          value={form.vat}
          onChange={update('vat')}
          placeholder="J-12345678-9"
        />
      </div>

      <div className="am-field">
        <label className="am-label" htmlFor="am-reg-phone">Teléfono</label>
        <input
          id="am-reg-phone"
          className="am-input"
          type="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={update('phone')}
          placeholder="+58 414 000 0000"
        />
      </div>

      {serverError && <div className="am-server-error">{serverError}</div>}

      <button className="am-submit" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>

      <p className="am-switch">
        ¿Ya tienes cuenta?{' '}
        <button className="am-switch-btn" type="button" onClick={onSwitch}>
          Inicia sesión
        </button>
      </p>
    </form>
  );
}
