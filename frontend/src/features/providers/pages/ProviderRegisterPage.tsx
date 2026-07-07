import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateProvider } from '../providers.hooks';
import { CreateProviderInput, ProviderType } from '../providers.api';

const PROVIDER_TYPES: { value: ProviderType; label: string; desc: string; icon: string }[] = [
  { value: 'agd',           label: 'AGD / Almacén',            desc: 'Almacén General de Depósito',      icon: 'warehouse' },
  { value: 'carrier',       label: 'Transportista',             desc: 'Flota de transporte terrestre',    icon: 'local_shipping' },
  { value: 'customs_agent', label: 'Agente Aduanal',            desc: 'Gestión documental aduanera',      icon: 'description' },
  { value: 'consolidator',  label: 'Consolidador',              desc: 'Consolidación / desconsolidación', icon: 'inventory_2' },
  { value: 'shipping_line', label: 'Naviera',                   desc: 'Línea marítima internacional',     icon: 'directions_boat' },
  { value: 'port_operator', label: 'Operador Portuario',        desc: 'TOS y operaciones portuarias',     icon: 'anchor' },
  { value: 'insurer',       label: 'Aseguradora',               desc: 'Seguros de carga y transporte',    icon: 'shield' },
  { value: 'inspection',    label: 'Inspección',                desc: 'Inspección y certificación',       icon: 'search' },
  { value: 'complementary', label: 'Servicios Complementarios', desc: 'Embalaje, fumigación, etc.',       icon: 'build' },
];

const STEPS = ['Tipo de proveedor', 'Información básica'];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[áàäâ]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íìïî]/g, 'i')
    .replace(/[óòöô]/g, 'o').replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function ProviderRegisterPage() {
  const navigate       = useNavigate();
  const createMutation = useCreateProvider();

  const [step, setStep]               = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState<ProviderType | null>(null);
  const [form, setForm]               = useState<Partial<CreateProviderInput>>({ legal_name: '', trade_name: '', tax_id: '', slug: '', metadata: {} });
  const [slugManual, setSlugManual]   = useState(false);
  const [errors, setErrors]           = useState<Record<string, string>>({});

  const set = (field: keyof CreateProviderInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setForm((f) => {
      const updated = { ...f, [field]: val || null };
      if (field === 'legal_name' && !slugManual) updated.slug = slugify(val);
      if (field === 'slug') setSlugManual(true);
      return updated;
    });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!selectedType) errs.type = 'Selecciona un tipo de proveedor';
    if (!form.legal_name || form.legal_name.length < 2) errs.legal_name = 'Razón social requerida';
    if (!form.slug || !/^[a-z0-9-]+$/.test(form.slug)) errs.slug = 'Slug inválido: solo letras minúsculas, números y guiones';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !selectedType) return;
    try {
      const provider = await createMutation.mutateAsync({
        provider_type: selectedType, legal_name: form.legal_name!,
        trade_name: form.trade_name || null, tax_id: form.tax_id || null,
        slug: form.slug!, metadata: {},
      });
      navigate(`/providers/${provider.id}`, { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrors({ _global: msg ?? 'Error al registrar proveedor' });
    }
  };

  return (
    <div className="dp-page" style={{ maxWidth: 800 }}>
      <button className="dp-btn dp-btn--link" onClick={() => navigate('/providers')} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← Volver a proveedores
      </button>

      {/* Step indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        {STEPS.map((label, i) => {
          const n = i + 1;
          const active = step >= n;
          return (
            <React.Fragment key={n}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700,
                  background: active ? 'var(--dp-navy)' : '#fff',
                  border: `2px solid ${active ? 'var(--dp-navy)' : 'var(--dp-border)'}`,
                  color: active ? '#fff' : 'var(--dp-muted)',
                }}>
                  {n}
                </div>
                <span style={{ fontSize: 13, color: active ? 'var(--dp-navy)' : 'var(--dp-muted)', fontWeight: active ? 700 : 400 }}>{label}</span>
              </div>
              {n < STEPS.length && <div style={{ flex: 1, height: 2, background: 'var(--dp-border)' }} />}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step 1: Type selection */}
      {step === 1 && (
        <div className="dp-card">
          <p className="dp-overline" style={{ marginBottom: 8 }}>Registro de Proveedor — Paso 1</p>
          <h1 className="dp-title" style={{ marginBottom: 4 }}>Selecciona el tipo de proveedor</h1>
          <p className="dp-sub">El tipo determina qué perfil especializado podrás configurar después de registrar.</p>
          <div className="dp-divider" />

          {errors.type && (
            <div className="dp-alert dp-alert--error" style={{ marginBottom: 16 }}>
              <span className="material-symbols-outlined">error</span><span>{errors.type}</span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
            {PROVIDER_TYPES.map((pt) => (
              <button key={pt.value} type="button" onClick={() => setSelectedType(pt.value)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6,
                  padding: '14px 16px', cursor: 'pointer', textAlign: 'left', borderRadius: 12, transition: 'all 0.2s',
                  background: selectedType === pt.value ? 'rgba(0,35,111,0.06)' : '#fff',
                  border: selectedType === pt.value ? '2px solid var(--dp-navy)' : '1px solid var(--dp-border)',
                  boxShadow: selectedType === pt.value ? '0 0 0 1px var(--dp-navy)' : 'none',
                  color: 'var(--dp-text)',
                }}
              >
                <div className="dp-icon-circle" style={{ background: selectedType === pt.value ? 'rgba(0,35,111,0.1)' : 'var(--dp-surface)', borderRadius: 8, width: 36, height: 36, minWidth: 36 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18, color: selectedType === pt.value ? 'var(--dp-navy)' : 'var(--dp-muted)' }}>{pt.icon}</span>
                </div>
                <strong style={{ fontSize: 13 }}>{pt.label}</strong>
                <span style={{ fontSize: 11, color: 'var(--dp-muted)' }}>{pt.desc}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="dp-btn dp-btn--primary" type="button" onClick={() => {
              if (!selectedType) { setErrors({ type: 'Selecciona un tipo' }); return; }
              setErrors({});
              setStep(2);
            }}>
              Continuar →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Basic info */}
      {step === 2 && selectedType && (
        <div className="dp-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <div className="dp-icon-circle" style={{ background: 'rgba(0,35,111,0.1)', borderRadius: 10, width: 40, height: 40, minWidth: 40 }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--dp-navy)' }}>{PROVIDER_TYPES.find((t) => t.value === selectedType)?.icon}</span>
            </div>
            <h1 className="dp-title" style={{ margin: 0 }}>{PROVIDER_TYPES.find((t) => t.value === selectedType)?.label}</h1>
          </div>
          <p className="dp-sub">Completa la información básica del proveedor. Podrás agregar el perfil especializado luego.</p>
          <div className="dp-divider" />

          {errors._global && (
            <div className="dp-alert dp-alert--error" style={{ marginBottom: 16 }}>
              <span className="material-symbols-outlined">error</span><span>{errors._global}</span>
            </div>
          )}

          <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }} id="provider-register-form">
            <div className="dp-form-group">
              <label className="dp-label" htmlFor="provider-legal-name">Razón social *</label>
              <input id="provider-legal-name" className={`dp-input${errors.legal_name ? ' dp-input--error' : ''}`}
                type="text" placeholder="AGD Venezuela, C.A." value={form.legal_name ?? ''} onChange={set('legal_name')} />
              {errors.legal_name && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{errors.legal_name}</span>}
            </div>

            <div className="dp-form-group">
              <label className="dp-label" htmlFor="provider-trade-name">Nombre comercial</label>
              <input id="provider-trade-name" className="dp-input"
                type="text" placeholder="Nombre que verán los clientes" value={form.trade_name ?? ''} onChange={set('trade_name')} />
            </div>

            <div className="dp-form-group">
              <label className="dp-label" htmlFor="provider-tax-id">RIF / NIT</label>
              <input id="provider-tax-id" className="dp-input"
                type="text" placeholder="J-12345678-9" value={form.tax_id ?? ''} onChange={set('tax_id')} />
            </div>

            <div className="dp-form-group">
              <label className="dp-label" htmlFor="provider-slug">
                Slug (URL pública) *
                <span style={{ fontWeight: 400, color: 'var(--dp-muted)', marginLeft: 8, fontSize: 11 }}>/{form.slug || 'mi-empresa'}</span>
              </label>
              <input id="provider-slug" className={`dp-input${errors.slug ? ' dp-input--error' : ''}`}
                style={{ fontFamily: 'monospace' }} type="text" placeholder="agd-venezuela"
                value={form.slug ?? ''} onChange={set('slug')} />
              {errors.slug && <span style={{ fontSize: 12, color: 'var(--dp-error)' }}>{errors.slug}</span>}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', marginTop: 8 }}>
              <button type="button" className="dp-btn dp-btn--ghost" onClick={() => setStep(1)}>← Cambiar tipo</button>
              <button type="submit" form="provider-register-form" className="dp-btn dp-btn--orange" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Registrando…' : 'Registrar proveedor →'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
