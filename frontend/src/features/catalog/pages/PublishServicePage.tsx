import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCategories, useCreateService } from '../catalog.hooks';
import { useAuthStore } from '@/lib/auth/auth.store';
import { ServiceImagesField } from '../components/ServiceImagesField';
import { PAYMENT_POLICY_OPTIONS, buildPaymentPolicy, getPaymentPolicyLabel, type PaymentPolicyType } from '../payment-policy';
import { SERVICE_TEMPLATES, getRecommendedTemplateKeys, type ServiceTemplate } from '../service-templates';

const REQUIREMENT_TYPES = [
  { value: 'document',  label: 'Documento' },
  { value: 'permit',    label: 'Licencia / Permiso' },
  { value: 'data',      label: 'Dato / Información' },
  { value: 'equipment', label: 'Equipo' },
  { value: 'condition', label: 'Condición previa' },
];

const CURRENCIES = ['USD', 'VES', 'EUR'];
const STEPS = ['Información', 'Tarifas', 'Documentos', 'Publicar'];

type RateRow        = { currencyCode: string; price: string; minQuantity: string };
type ReqRow         = { requirementType: string; name: string; description: string; mandatory: boolean };
type DocInputRow    = { label: string; required: boolean; typeKey?: string };
type DocStatusRow   = { label: string; isFinal: boolean; color?: string; statusKey?: string };
type DeliverableRow = { label: string; description: string };

function toKey(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'doc';
}

function toSlug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function Stepper({ current }: { current: number }) {
  return (
    <div style={{ display: 'flex', marginBottom: 32, position: 'relative', alignItems: 'center' }}>
      <div style={{ position: 'absolute', top: 15, left: '8%', right: '8%', height: 2, background: 'var(--dp-border)', zIndex: 0 }} />
      {STEPS.map((label, i) => {
        const idx  = i + 1;
        const done = idx < current;
        const active = idx === current;
        return (
          <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: done ? 'var(--dp-success)' : active ? 'var(--dp-navy)' : '#fff',
              border: `2px solid ${done ? 'var(--dp-success)' : active ? 'var(--dp-navy)' : 'var(--dp-border)'}`,
              color: done || active ? '#fff' : 'var(--dp-muted)',
              fontWeight: 700, fontSize: 13, marginBottom: 8,
            }}>
              {done ? '✓' : idx}
            </div>
            <span style={{ fontSize: 12, color: active ? 'var(--dp-navy)' : 'var(--dp-muted)', textAlign: 'center', fontWeight: active ? 700 : 400 }}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function SectionHeader({ icon, title, subtitle, onAdd, addLabel }: {
  icon: string; title: string; subtitle?: string; onAdd?: () => void; addLabel?: string;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, paddingBottom: 10, borderBottom: '2px solid var(--dp-navy)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--dp-navy)' }}>{icon}</span>
        <div>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
          {subtitle && <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--dp-muted)' }}>{subtitle}</p>}
        </div>
      </div>
      {onAdd && (
        <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={onAdd} type="button" style={{ flexShrink: 0 }}>
          + {addLabel ?? 'Añadir'}
        </button>
      )}
    </div>
  );
}

export function PublishServicePage() {
  const navigate    = useNavigate();
  const { user }    = useAuthStore();
  const providerId  = String(user?.partner_id || '');

  const { data: categories = [] } = useCategories();
  const createService = useCreateService();

  const [step, setStep]   = useState(1);
  const [error, setError] = useState('');

  // Step 1
  const [name, setName]                       = useState('');
  const [slug, setSlug]                       = useState('');
  const [slugTouched, setSlugTouched]         = useState(false);
  const [description, setDescription]         = useState('');
  const [categoryId, setCategoryId]           = useState('');
  const [slaMinutes, setSlaMinutes]           = useState('60');
  const [requiresSiduneaRef, setRequiresSidunea] = useState(false);
  const [requiresDocs, setRequiresDocs]       = useState(false);
  const [images, setImages]                   = useState<string[]>([]);

  // Step 2
  const [rates, setRates] = useState<RateRow[]>([{ currencyCode: 'USD', price: '', minQuantity: '1' }]);
  const [paymentPolicyType, setPaymentPolicyType] = useState<PaymentPolicyType>('full_upfront');

  // Step 3
  const [docInputs,    setDocInputs]    = useState<DocInputRow[]>([]);
  const [docStatuses,  setDocStatuses]  = useState<DocStatusRow[]>([]);
  const [deliverables, setDeliverables] = useState<DeliverableRow[]>([]);
  const [reqs,         setReqs]         = useState<ReqRow[]>([]);

  // Step 4
  const [published, setPublished] = useState(false);

  // Plantilla seleccionada
  const [templateKey, setTemplateKey] = useState('');
  const recommendedKeys = getRecommendedTemplateKeys(user?.roles ?? []);

  useEffect(() => {
    if (!slugTouched && name) setSlug(toSlug(name));
  }, [name, slugTouched]);

  const applyTemplate = (key: string) => {
    setError('');
    setTemplateKey(key);
    if (!key) return;
    const t = SERVICE_TEMPLATES.find((x) => x.key === key);
    if (!t) return;

    // Campos básicos: solo se rellenan si están vacíos (no se pisa lo que el usuario escribió).
    if (!name.trim()) setName(t.name);
    if (!description.trim()) setDescription(t.description);
    if (!categoryId && t.categorySlug) {
      const cat = categories.find((c) => c.slug === t.categorySlug);
      if (cat) setCategoryId(cat.id);
    }
    if (t.docInputs.some((d) => d.required) || t.docInputs.length > 0) setRequiresDocs(true);

    // Bloques de la plantilla (estos sí se reemplazan: son el núcleo de la plantilla).
    setDocInputs(t.docInputs.map((d) => ({ label: d.label, required: d.required, typeKey: d.typeKey })));
    setDocStatuses(t.estados.map((s) => ({ label: s.label, isFinal: s.isFinal, color: s.color, statusKey: s.statusKey })));
    setDeliverables(t.deliverables.map((d) => ({ label: d.label, description: d.description })));
  };

  const clearTemplate = () => {
    setTemplateKey('');
    setDocInputs([]);
    setDocStatuses([]);
    setDeliverables([]);
  };

  const selectedTemplate: ServiceTemplate | undefined = SERVICE_TEMPLATES.find((t) => t.key === templateKey);

  const validateStep1 = () => {
    if (!name.trim())        return 'El nombre del servicio es requerido.';
    if (!slug.trim())        return 'El slug es requerido.';
    if (!description.trim()) return 'La descripción es requerida.';
    if (!categoryId)         return 'Selecciona una categoría.';
    return '';
  };
  const validateStep2 = () => {
    for (const r of rates.filter((r) => r.price.trim()))
      if (parseFloat(r.price) <= 0) return 'El precio debe ser mayor a 0.';
    return '';
  };
  const next = () => {
    setError('');
    if (step === 1) { const e = validateStep1(); if (e) return setError(e); }
    if (step === 2) { const e = validateStep2(); if (e) return setError(e); }
    setStep((s) => s + 1);
  };
  const prev = () => { setError(''); setStep((s) => s - 1); };

  const addRate    = () => setRates([...rates, { currencyCode: 'USD', price: '', minQuantity: '1' }]);
  const removeRate = (i: number) => setRates(rates.filter((_, idx) => idx !== i));
  const updateRate = (i: number, key: keyof RateRow, val: string) =>
    setRates(rates.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));

  const addReq    = () => setReqs([...reqs, { requirementType: 'document', name: '', description: '', mandatory: true }]);
  const removeReq = (i: number) => setReqs(reqs.filter((_, idx) => idx !== i));
  const updateReq = (i: number, key: keyof ReqRow, val: string | boolean) =>
    setReqs(reqs.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));

  const addDocInput    = () => setDocInputs([...docInputs, { label: '', required: true }]);
  const removeDocInput = (i: number) => setDocInputs(docInputs.filter((_, idx) => idx !== i));
  const updateDocInput = (i: number, key: keyof DocInputRow, val: string | boolean) =>
    setDocInputs(docInputs.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));

  const addDocStatus    = () => setDocStatuses([...docStatuses, { label: '', isFinal: false }]);
  const removeDocStatus = (i: number) => setDocStatuses(docStatuses.filter((_, idx) => idx !== i));
  const updateDocStatus = (i: number, key: keyof DocStatusRow, val: string | boolean) =>
    setDocStatuses(docStatuses.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));

  const addDeliverable    = () => setDeliverables([...deliverables, { label: '', description: '' }]);
  const removeDeliverable = (i: number) => setDeliverables(deliverables.filter((_, idx) => idx !== i));
  const updateDeliverable = (i: number, key: keyof DeliverableRow, val: string) =>
    setDeliverables(deliverables.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));

  const handleSubmit = async () => {
    setError('');
    if (!providerId) {
      setError('Tu cuenta no tiene un proveedor asociado. Contacta al administrador.');
      return;
    }
    const validRates = rates
      .filter((r) => r.price.trim() && parseFloat(r.price) > 0)
      .map((r) => ({ currencyCode: r.currencyCode, price: parseFloat(r.price), minQuantity: parseFloat(r.minQuantity) || 1 }));
    const validReqs = reqs
      .filter((r) => r.name.trim())
      .map((r) => ({ requirementType: r.requirementType, name: r.name.trim(), description: r.description.trim() || undefined, mandatory: r.mandatory }));
    const validDocInputs = docInputs
      .filter((d) => d.label.trim())
      .map((d) => ({ typeKey: d.typeKey || toKey(d.label), label: d.label.trim(), required: d.required }));
    const validDocStatuses = docStatuses
      .filter((s) => s.label.trim())
      .map((s) => ({ statusKey: s.statusKey || toKey(s.label), label: s.label.trim(), color: s.color || 'grey', isFinal: s.isFinal }));
    const validDeliverables = deliverables
      .filter((d) => d.label.trim())
      .map((d) => ({ label: d.label.trim(), description: d.description.trim() || undefined }));
    try {
      await createService.mutateAsync({
        providerId, categoryId, name: name.trim(), slug: slug.trim(), description: description.trim(),
        slaMinutes: slaMinutes ? parseInt(slaMinutes, 10) : undefined,
        requiresSiduneaReference: requiresSiduneaRef, requiresDocuments: requiresDocs, published, images,
        paymentPolicy: buildPaymentPolicy(paymentPolicyType),
        rates: validRates, requirements: validReqs,
        docInputs: validDocInputs, docStatuses: validDocStatuses, deliverables: validDeliverables,
      });
      navigate('/dashboard/services');
    } catch (err: any) {
      const data = err.response?.data;
      const fieldErrors = data?.errors as Record<string, string[]> | undefined;
      if (fieldErrors && Object.keys(fieldErrors).length > 0) {
        const lines = Object.entries(fieldErrors)
          .map(([path, msgs]) => `${path}: ${msgs.join(', ')}`);
        setError(lines.join(' • '));
      } else {
        setError(data?.message || 'Error al guardar el servicio.');
      }
    }
  };

  const selectedCategory = categories.find((c) => c.id === categoryId);

  return (
    <div className="dp-page" style={{ maxWidth: 800 }}>
      <button className="dp-btn dp-btn--link" onClick={() => navigate('/dashboard/services')} type="button" style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}>
        ← Mis Servicios
      </button>

      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Catálogo de Servicios</span>
          <h1 className="dp-title">Publicar Nuevo Servicio</h1>
          <p className="dp-sub">Completa los pasos para añadir tu servicio al marketplace AGD.</p>
          <div className="dp-divider" />
        </div>
      </div>

      <Stepper current={step} />

      <div className="dp-card">
        {/* ── Step 1: Información básica ───────────────────────────────────── */}
        {step === 1 && (
          <div>
            {/* Selector de plantilla */}
            <div style={{ border: '1px solid var(--dp-border)', borderRadius: 10, padding: 16, marginBottom: 24, background: 'var(--dp-surface)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--dp-navy)' }}>auto_awesome</span>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>Empezar desde una plantilla (opcional)</p>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--dp-muted)' }}>
                Carga una base de estados, documentos y entregables según el tipo de servicio. Podrás editar o quitar todo en los siguientes pasos.
              </p>
              <select
                className="dp-select"
                value={templateKey}
                onChange={(e) => applyTemplate(e.target.value)}
              >
                <option value="">— Sin plantilla (configurar manualmente) —</option>
                {Array.from(new Set(SERVICE_TEMPLATES.map((t) => t.group))).map((group) => (
                  <optgroup key={group} label={group}>
                    {SERVICE_TEMPLATES.filter((t) => t.group === group).map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.name}{recommendedKeys.includes(t.key) ? ' ★ recomendada para tu rol' : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {selectedTemplate && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12, padding: '10px 12px', borderRadius: 8, background: 'rgba(7, 35, 73, 0.05)', border: '1px solid var(--dp-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--dp-text)' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--dp-success)' }}>check_circle</span>
                    <span>
                      Plantilla <strong>{selectedTemplate.name}</strong> aplicada:{' '}
                      {selectedTemplate.estados.length} estados ·{' '}
                      {selectedTemplate.docInputs.length} documentos ·{' '}
                      {selectedTemplate.deliverables.length} entregables
                    </span>
                  </div>
                  <button type="button" className="dp-btn dp-btn--ghost dp-btn--sm" onClick={clearTemplate} style={{ flexShrink: 0 }}>
                    Quitar
                  </button>
                </div>
              )}
            </div>

            <p className="dp-overline" style={{ marginBottom: 20 }}>Información Básica</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 4 }}>
              <div className="dp-form-group">
                <label className="dp-label">Nombre del Servicio *</label>
                <input className="dp-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Agenciamiento Aduanal de Importación" />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Categoría *</label>
                <select className="dp-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">— Selecciona categoría —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="dp-form-group" style={{ marginBottom: 20 }}>
              <label className="dp-label">Slug (URL amigable) *</label>
              <input className="dp-input" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} placeholder="Ej. agenciamiento-aduanal-importacion" />
              <span style={{ fontSize: 12, color: 'var(--dp-muted)', marginTop: 4, display: 'block' }}>Generado automáticamente. Solo letras minúsculas, números y guiones.</span>
            </div>
            <div className="dp-form-group" style={{ marginBottom: 20 }}>
              <label className="dp-label">Descripción *</label>
              <textarea className="dp-input" style={{ minHeight: 100, paddingTop: 10, resize: 'vertical' }} value={description}
                onChange={(e) => setDescription(e.target.value)} placeholder="Describe tu servicio, cobertura, modalidades, ventajas, etc." />
            </div>
            <div className="dp-form-group" style={{ marginBottom: 20 }}>
              <label className="dp-label">Fotos del servicio</label>
              <ServiceImagesField images={images} onChange={setImages} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="dp-form-group">
                <label className="dp-label">SLA estimado (minutos)</label>
                <input type="number" className="dp-input" value={slaMinutes} onChange={(e) => setSlaMinutes(e.target.value)} min={0} placeholder="Ej. 60" />
              </div>
              <div className="dp-form-group">
                <label className="dp-label">Opciones adicionales</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', fontSize: 14 }}>
                    <input type="checkbox" checked={requiresSiduneaRef} onChange={(e) => setRequiresSidunea(e.target.checked)} />
                    Requiere referencia SIDUNEA
                  </label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', fontSize: 14 }}>
                    <input type="checkbox" checked={requiresDocs} onChange={(e) => setRequiresDocs(e.target.checked)} />
                    Requiere documentos
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Tarifas ──────────────────────────────────────────────── */}
        {step === 2 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <p className="dp-overline" style={{ margin: 0 }}>Tarifas de Referencia</p>
              <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={addRate} type="button">+ Añadir tarifa</button>
            </div>
            <p style={{ margin: '0 0 20px', fontSize: 13, color: 'var(--dp-muted)' }}>Opcional. Los clientes también pueden solicitar una cotización personalizada.</p>
            <div className="dp-form-group" style={{ marginBottom: 24 }}>
              <label className="dp-label">Política de pago del servicio</label>
              <div style={{ display: 'grid', gap: 10 }}>
                {PAYMENT_POLICY_OPTIONS.map((option) => (
                  <label key={option.value} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 10, border: `1px solid ${paymentPolicyType === option.value ? 'var(--dp-navy)' : 'var(--dp-border)'}`, background: paymentPolicyType === option.value ? 'rgba(7, 35, 73, 0.04)' : '#fff', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="paymentPolicy"
                      value={option.value}
                      checked={paymentPolicyType === option.value}
                      onChange={() => setPaymentPolicyType(option.value)}
                      style={{ marginTop: 3 }}
                    />
                    <span>
                      <strong style={{ display: 'block', fontSize: 14, color: 'var(--dp-text)' }}>{option.label}</strong>
                      <span style={{ display: 'block', fontSize: 12, color: 'var(--dp-muted)', marginTop: 2 }}>{option.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
            {rates.length === 0 && (
              <div className="dp-empty" style={{ padding: '24px 0' }}>
                <span className="material-symbols-outlined">price_change</span>
                <h3>Sin tarifas</h3>
                <p>Los clientes solicitarán cotización directamente.</p>
              </div>
            )}
            {rates.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-end', gap: 12, padding: '16px 0', borderBottom: '1px solid var(--dp-border)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, flex: 1 }}>
                  <div className="dp-form-group">
                    <label className="dp-label">Moneda</label>
                    <select className="dp-select" value={r.currencyCode} onChange={(e) => updateRate(i, 'currencyCode', e.target.value)}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="dp-form-group">
                    <label className="dp-label">Precio *</label>
                    <input type="number" className="dp-input" value={r.price} onChange={(e) => updateRate(i, 'price', e.target.value)} placeholder="0.00" min="0" step="0.01" />
                  </div>
                  <div className="dp-form-group">
                    <label className="dp-label">Cantidad mínima</label>
                    <input type="number" className="dp-input" value={r.minQuantity} onChange={(e) => updateRate(i, 'minQuantity', e.target.value)} min="1" />
                  </div>
                </div>
                <button type="button" onClick={() => removeRate(i)} style={{ background: 'transparent', border: 'none', color: 'var(--dp-error)', cursor: 'pointer', fontSize: 18, padding: '0 4px', flexShrink: 0 }}>✕</button>
              </div>
            ))}
          </div>
        )}

        {/* ── Step 3: Documentos y flujo ───────────────────────────────────── */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>

            {/* A. Archivos del cliente */}
            <div>
              <SectionHeader
                icon="upload_file"
                title="Archivos del cliente"
                subtitle="Documentos que el importador/exportador debe entregar al solicitar este servicio"
                onAdd={addDocInput}
                addLabel="Añadir archivo"
              />
              {docInputs.length === 0 && (
                <div className="dp-empty" style={{ padding: '20px 0' }}>
                  <span className="material-symbols-outlined">folder_open</span>
                  <p>Sin archivos definidos. El cliente no deberá subir documentos.</p>
                </div>
              )}
              {docInputs.map((d, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--dp-border)' }}>
                  <div className="dp-form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <input className="dp-input" value={d.label} onChange={(e) => updateDocInput(i, 'label', e.target.value)}
                      placeholder="Ej. Bill of Lading (BL)" />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap', color: 'var(--dp-muted)' }}>
                    <input type="checkbox" checked={d.required} onChange={(e) => updateDocInput(i, 'required', e.target.checked)} />
                    Obligatorio
                  </label>
                  <button type="button" onClick={() => removeDocInput(i)} style={{ background: 'transparent', border: 'none', color: 'var(--dp-error)', cursor: 'pointer', fontSize: 18, flexShrink: 0 }}>✕</button>
                </div>
              ))}
            </div>

            {/* B. Estatus del proceso documental */}
            <div>
              <SectionHeader
                icon="fact_check"
                title="Estados del expediente"
                subtitle="Fases por las que pasa el procesamiento — el cliente verá estos estados en su expediente"
                onAdd={addDocStatus}
                addLabel="Añadir estado"
              />
              {docStatuses.length === 0 && (
                <div className="dp-empty" style={{ padding: '20px 0' }}>
                  <span className="material-symbols-outlined">rule</span>
                  <p>Sin estados definidos. Se usarán los estados predeterminados del sistema.</p>
                </div>
              )}
              {docStatuses.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--dp-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: '50%', background: 'var(--dp-navy)', color: '#fff', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                    {i + 1}
                  </div>
                  <div className="dp-form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <input className="dp-input" value={s.label} onChange={(e) => updateDocStatus(i, 'label', e.target.value)}
                      placeholder={`Ej. ${['Documentos recibidos', 'En revisión SENIAT', 'Declaración presentada', 'Levante autorizado'][i % 4]}`} />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap', color: 'var(--dp-muted)' }}>
                    <input type="checkbox" checked={s.isFinal} onChange={(e) => updateDocStatus(i, 'isFinal', e.target.checked)} />
                    Estado final
                  </label>
                  <button type="button" onClick={() => removeDocStatus(i)} style={{ background: 'transparent', border: 'none', color: 'var(--dp-error)', cursor: 'pointer', fontSize: 18, flexShrink: 0 }}>✕</button>
                </div>
              ))}
            </div>

            {/* C. Documentos entregables al cliente */}
            <div>
              <SectionHeader
                icon="inventory_2"
                title="Documentos entregables al cliente"
                subtitle="Documentos que el agente entrega al importador/exportador al completar el servicio"
                onAdd={addDeliverable}
                addLabel="Añadir entregable"
              />
              {deliverables.length === 0 && (
                <div className="dp-empty" style={{ padding: '20px 0' }}>
                  <span className="material-symbols-outlined">outbox</span>
                  <p>Sin entregables definidos.</p>
                </div>
              )}
              {deliverables.map((d, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--dp-border)' }}>
                  <div className="dp-form-group" style={{ flex: '0 0 200px', marginBottom: 0 }}>
                    <input className="dp-input" value={d.label} onChange={(e) => updateDeliverable(i, 'label', e.target.value)}
                      placeholder="Ej. Declaración Aduanal" />
                  </div>
                  <div className="dp-form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <input className="dp-input" value={d.description} onChange={(e) => updateDeliverable(i, 'description', e.target.value)}
                      placeholder="Descripción opcional (formato, notas, plazos…)" />
                  </div>
                  <button type="button" onClick={() => removeDeliverable(i)} style={{ background: 'transparent', border: 'none', color: 'var(--dp-error)', cursor: 'pointer', fontSize: 18, flexShrink: 0, marginTop: 8 }}>✕</button>
                </div>
              ))}
            </div>

            {/* D. Requisitos previos */}
            <div>
              <SectionHeader
                icon="checklist"
                title="Requisitos previos del servicio"
                subtitle="Habilitaciones, licencias o documentos que el cliente debe poseer antes de contratar"
                onAdd={addReq}
                addLabel="Añadir requisito"
              />
              {reqs.length === 0 && (
                <div className="dp-empty" style={{ padding: '20px 0' }}>
                  <span className="material-symbols-outlined">checklist</span>
                  <p>Sin requisitos previos.</p>
                </div>
              )}
              {reqs.map((r, i) => (
                <div key={i} style={{ padding: '10px 0', borderBottom: '1px solid var(--dp-border)', display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className="dp-form-group" style={{ flex: '0 0 140px', marginBottom: 0 }}>
                    <select className="dp-select" value={r.requirementType} onChange={(e) => updateReq(i, 'requirementType', e.target.value)}>
                      {REQUIREMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div className="dp-form-group" style={{ flex: '1 1 160px', marginBottom: 0 }}>
                    <input className="dp-input" value={r.name} onChange={(e) => updateReq(i, 'name', e.target.value)} placeholder="Ej. RIF vigente" />
                  </div>
                  <div className="dp-form-group" style={{ flex: '2 1 200px', marginBottom: 0 }}>
                    <input className="dp-input" value={r.description} onChange={(e) => updateReq(i, 'description', e.target.value)} placeholder="Detalles opcionales" />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap', color: 'var(--dp-muted)' }}>
                    <input type="checkbox" checked={r.mandatory} onChange={(e) => updateReq(i, 'mandatory', e.target.checked)} />
                    Oblig.
                  </label>
                  <button type="button" onClick={() => removeReq(i)} style={{ background: 'transparent', border: 'none', color: 'var(--dp-error)', cursor: 'pointer', fontSize: 18 }}>✕</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 4: Revisar y publicar ───────────────────────────────────── */}
        {step === 4 && (
          <div>
            <p className="dp-overline" style={{ marginBottom: 20 }}>Revisar y Publicar</p>
            <div style={{ background: 'var(--dp-surface)', borderRadius: 10, padding: '4px 16px', marginBottom: 24, border: '1px solid var(--dp-border)' }}>
              {[
                { label: 'Nombre',              value: name },
                { label: 'Slug',                value: `/marketplace/services/${slug}` },
                { label: 'Categoría',           value: selectedCategory?.name ?? '—' },
                { label: 'Fotos',               value: images.length ? `${images.length} foto(s)` : '—' },
                { label: 'SLA',                 value: slaMinutes ? `${slaMinutes} min` : '—' },
                { label: 'Requiere SIDUNEA',    value: requiresSiduneaRef ? 'Sí' : 'No' },
                { label: 'Tarifas',             value: `${rates.filter((r) => r.price).length} tarifa(s)` },
                { label: 'Política de pago',    value: getPaymentPolicyLabel(buildPaymentPolicy(paymentPolicyType)) },
                { label: 'Archivos del cliente',value: `${docInputs.filter((d) => d.label).length} archivo(s)` },
                { label: 'Estados del expediente', value: `${docStatuses.filter((s) => s.label).length} estado(s)` },
                { label: 'Entregables',         value: `${deliverables.filter((d) => d.label).length} entregable(s)` },
                { label: 'Requisitos previos',  value: `${reqs.filter((r) => r.name).length} requisito(s)` },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--dp-border)', fontSize: 13 }}>
                  <span style={{ color: 'var(--dp-muted)' }}>{label}</span>
                  <span style={{ fontWeight: 600 }}>{value}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 20, background: 'var(--dp-surface)', borderRadius: 10, border: '1px solid var(--dp-border)', marginBottom: 8 }}>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700 }}>Estado de publicación</p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--dp-muted)' }}>
                  {published ? 'Visible en el marketplace inmediatamente tras guardar.' : 'Se guarda como borrador. No aparece en el marketplace.'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button type="button" onClick={() => setPublished(!published)} style={{
                  width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: published ? 'var(--dp-navy)' : 'var(--dp-border)', position: 'relative', transition: 'background 0.2s',
                }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, transform: published ? 'translateX(20px)' : 'translateX(2px)', transition: 'transform 0.2s' }} />
                </button>
                <span style={{ fontSize: 14, fontWeight: 600, color: published ? 'var(--dp-navy)' : 'var(--dp-muted)' }}>
                  {published ? 'Publicado' : 'Borrador'}
                </span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="dp-alert dp-alert--error" style={{ marginTop: 16 }}>
            <span className="material-symbols-outlined">error</span><span>{error}</span>
          </div>
        )}

        {/* Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 24, marginTop: 16, borderTop: '1px solid var(--dp-border)' }}>
          {step > 1
            ? <button className="dp-btn dp-btn--ghost" onClick={prev} type="button">← Anterior</button>
            : <button className="dp-btn dp-btn--ghost" onClick={() => navigate('/dashboard/services')} type="button">Cancelar</button>
          }
          {step < 4 ? (
            <button className="dp-btn dp-btn--primary" onClick={next} type="button">Siguiente →</button>
          ) : (
            <button
              className={`dp-btn ${published ? 'dp-btn--orange' : 'dp-btn--primary'}`}
              onClick={handleSubmit}
              disabled={createService.isPending}
              type="button"
            >
              {createService.isPending ? 'Guardando…' : published ? 'Publicar Servicio' : 'Guardar como Borrador'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
