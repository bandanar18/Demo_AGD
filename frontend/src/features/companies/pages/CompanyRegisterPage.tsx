import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateCompany } from '../companies.hooks';
import type { CreateCompanyInput } from '../companies.api';

const COUNTRY_OPTIONS = [
  { code: 'VE', label: 'Venezuela' },
  { code: 'CO', label: 'Colombia' },
  { code: 'BR', label: 'Brasil' },
  { code: 'US', label: 'Estados Unidos' },
  { code: 'PA', label: 'Panamá' },
];

export function CompanyRegisterPage() {
  const navigate       = useNavigate();
  const createMutation = useCreateCompany();

  const [form, setForm] = useState<CreateCompanyInput>({
    name: '', vat: '', email: '', phone: '', street: '',
    city: '', state_name: '', country_code: 'VE', website: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (field: keyof CreateCompanyInput) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value || null }));

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name || form.name.length < 2) errs.name = 'Nombre debe tener al menos 2 caracteres';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Email inválido';
    if (form.website && !form.website.startsWith('http')) errs.website = 'Debe iniciar con http';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      const company = await createMutation.mutateAsync(form);
      navigate(`/companies/${company.id}`, { replace: true });
    } catch (err: any) {
      setErrors({ _global: err?.response?.data?.message ?? 'Error al registrar empresa' });
    }
  };

  return (
    <div className="dp-page" style={{ maxWidth: 720 }}>
      <button className="dp-btn dp-btn--link" onClick={() => navigate(-1)} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← Volver
      </button>

      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Directorio</span>
          <h1 className="dp-title">Registrar Empresa</h1>
          <p className="dp-sub">Completa los datos. Los campos marcados con * son obligatorios.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <div className="dp-card">
        {errors._global && (
          <div className="dp-alert dp-alert--error" style={{ marginBottom: 20 }}>
            <span className="material-symbols-outlined">error</span><span>{errors._global}</span>
          </div>
        )}

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="dp-form-group">
            <label className="dp-label" htmlFor="company-name">Razón social *</label>
            <input id="company-name" type="text" placeholder="Ejemplo: AGD Venezuela, C.A."
              className={`dp-input${errors.name ? ' dp-input--error' : ''}`}
              value={form.name ?? ''} onChange={set('name')} />
            {errors.name && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{errors.name}</span>}
          </div>

          <div className="dp-form-group">
            <label className="dp-label" htmlFor="company-vat">RIF / NIT</label>
            <input id="company-vat" type="text" placeholder="J-12345678-9"
              className="dp-input" value={form.vat ?? ''} onChange={set('vat')} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="company-email">Email corporativo</label>
              <input id="company-email" type="email" placeholder="contacto@empresa.com"
                className={`dp-input${errors.email ? ' dp-input--error' : ''}`}
                value={form.email ?? ''} onChange={set('email')} />
              {errors.email && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{errors.email}</span>}
            </div>
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="company-phone">Teléfono</label>
              <input id="company-phone" type="tel" placeholder="+58 212 555-0000"
                className="dp-input" value={form.phone ?? ''} onChange={set('phone')} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="company-street">Dirección</label>
              <input id="company-street" type="text" placeholder="Av. Principal, Edificio…"
                className="dp-input" value={form.street ?? ''} onChange={set('street')} />
            </div>
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="company-city">Ciudad</label>
              <input id="company-city" type="text" placeholder="Puerto Cabello"
                className="dp-input" value={form.city ?? ''} onChange={set('city')} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="company-state">Estado / Provincia</label>
              <input id="company-state" type="text" placeholder="Carabobo"
                className="dp-input" value={form.state_name ?? ''} onChange={set('state_name')} />
            </div>
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="company-country">País</label>
              <select id="company-country" className="dp-select" value={form.country_code ?? 'VE'} onChange={set('country_code')}>
                {COUNTRY_OPTIONS.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div className="dp-form-group">
            <label className="dp-label" htmlFor="company-website">Sitio web</label>
            <input id="company-website" type="url" placeholder="https://empresa.com"
              className={`dp-input${errors.website ? ' dp-input--error' : ''}`}
              value={form.website ?? ''} onChange={set('website')} />
            {errors.website && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{errors.website}</span>}
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="dp-btn dp-btn--ghost" onClick={() => navigate(-1)}>Cancelar</button>
            <button type="submit" className="dp-btn dp-btn--orange" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Registrando…' : 'Registrar empresa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
