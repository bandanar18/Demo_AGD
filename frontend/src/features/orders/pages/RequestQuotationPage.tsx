import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useRequestQuotation } from '../orders.hooks';
import { useServiceBySlug } from '@/features/catalog/catalog.hooks';
import { ordersApi } from '../orders.api';
import type { OperationType } from '../orders.api';
import { DocUploader, type FileEntry } from '../components/DocUploader';
import { getPaymentPolicyLabel, getPaymentPolicySummary, type PaymentPolicy } from '@/features/catalog/payment-policy';

const OPERATION_TYPES: { value: OperationType; label: string }[] = [
  { value: 'import',         label: 'Importación' },
  { value: 'export',         label: 'Exportación' },
  { value: 'transit',        label: 'Tránsito' },
  { value: 'reexport',       label: 'Re-exportación' },
  { value: 'bonded_storage', label: 'Depósito aduanero' },
];

const OP_LABEL: Record<OperationType, string> = {
  import: 'Importación', export: 'Exportación', transit: 'Tránsito',
  reexport: 'Re-exportación', bonded_storage: 'Depósito aduanero',
};

type Step = 1 | 2 | 3;

const STEP_LABELS: Record<Step, string> = {
  1: 'Datos de la operación',
  2: 'Documentos requeridos',
  3: 'Revisar y enviar',
};

export function RequestQuotationPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const serviceSlug = params.get('service') ?? '';
  const providerId   = params.get('provider') ?? '';

  const { data: service, isLoading: isLoadingService } = useServiceBySlug(serviceSlug);
  const requestMutation = useRequestQuotation();

  // ── Step state ──────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>(1);

  // Step 1 fields
  const [operationType, setOperationType] = useState<OperationType>('import');
  const [quantity,     setQuantity]     = useState('1');
  const [cargoType,    setCargoType]    = useState('');
  const [cargoCount,   setCargoCount]   = useState('');
  const [origin,       setOrigin]       = useState('');
  const [destination,  setDestination]  = useState('');
  const [notes,        setNotes]        = useState('');

  // Step 2 files — driven by service.docInputs, not a static table
  const [fileEntries, setFileEntries] = useState<FileEntry[]>([]);

  useEffect(() => {
    if (!service?.docInputs) return;
    setFileEntries(
      [...service.docInputs]
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((d) => ({ spec: { type: d.typeKey, label: d.label, required: d.required }, file: null })),
    );
  }, [service?.id]);

  const handleOpChange = (op: OperationType) => {
    setOperationType(op);
  };

  // Submit
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploading,   setUploading]   = useState(false);

  // ── Validation ──────────────────────────────────────────────────────────
  const requiredMissing = fileEntries.filter((e) => e.spec.required && !e.file);
  const canProceedStep2 = requiredMissing.length === 0;

  const onStep1Submit = (e: FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const onStep2Next = () => {
    if (!canProceedStep2) return;
    setStep(3);
  };

  const onSubmit = async () => {
    setServerError(null);
    if (!service) return;

    try {
      // 1. Create quotation
      const quotation = await new Promise<{ id: string }>((resolve, reject) => {
        requestMutation.mutate(
          {
            serviceId:     service.id,
            providerId:    providerId || service.providerId,
            operationType,
            quantity:      parseFloat(quantity) || 1,
            notes:         notes || undefined,
            cargoSummary:  cargoType ? { type: cargoType, count: cargoCount } : undefined,
            origin:        origin      ? { location: origin }      : undefined,
            destination:   destination ? { location: destination } : undefined,
          },
          {
            onSuccess: (q) => resolve(q as { id: string }),
            onError:   (err: any) => reject(err),
          },
        );
      });

      // 2. Upload each file sequentially
      const filesToUpload = fileEntries.filter((e) => e.file !== null);
      if (filesToUpload.length > 0) {
        setUploading(true);
        const uploadErrors: string[] = [];
        for (const entry of filesToUpload) {
          try {
            await ordersApi.uploadQuotationDocument(
              quotation.id,
              entry.file!,
              entry.spec.type,
              entry.spec.label,
            );
          } catch {
            uploadErrors.push(entry.spec.label);
          }
        }
        if (uploadErrors.length > 0) {
          // Navigate anyway — quotation exists, user can re-upload from detail page
          navigate(
            `/dashboard/quotations/${quotation.id}?uploadError=${encodeURIComponent(uploadErrors.join(', '))}`,
            { replace: true },
          );
          return;
        }
      }

      navigate(`/dashboard/quotations/${quotation.id}`, { replace: true });
    } catch (err: any) {
      setUploading(false);
      const msg = err?.response?.data?.message;
      setServerError(
        typeof msg === 'string' ? msg
        : Array.isArray(msg) ? msg[0]
        : 'Error al crear la solicitud. Verifica tu sesión e intenta de nuevo.',
      );
    }
  };

  // ── Loading skeleton ────────────────────────────────────────────────────
  if (isLoadingService) {
    return <div className="rfq-shell"><div className="detail-skeleton" /></div>;
  }

  const providerName = service?.provider?.tradeName || service?.provider?.legalName || 'Proveedor';
  const paymentPolicy = service?.serviceScope?.paymentPolicy as PaymentPolicy | undefined;
  const isSubmitting = requestMutation.isPending || uploading;

  return (
    <div className="rfq-shell">
      {/* Header */}
      <header className="rfq-header">
        <button
          type="button"
          className="back-link"
          onClick={() => step > 1 ? setStep((s) => (s - 1) as Step) : navigate(serviceSlug ? `/marketplace/services/${serviceSlug}` : '/marketplace')}
        >
          {step > 1 ? '← Paso anterior' : (service ? service.name : 'Volver')}
        </button>
        <h1>Solicitar servicio</h1>
        {service && (
          <p className="rfq-subtitle">{providerName} · {service.category?.name}</p>
        )}
      </header>

      {/* Step indicator */}
      <div className="rfq-stepper">
        {([1, 2, 3] as Step[]).map((s, i) => (
          <>
            <div
              key={s}
              className={`rfq-step ${step === s ? 'rfq-step--active' : ''} ${step > s ? 'rfq-step--done' : ''}`}
            >
              <div className="rfq-step-circle">{step > s ? '✓' : s}</div>
              <span className="rfq-step-label">{STEP_LABELS[s]}</span>
            </div>
            {i < 2 && <div className="rfq-step-connector" key={`c-${s}`} />}
          </>
        ))}
      </div>

      {/* ── STEP 1: Datos de operación ─────────────────────────────────── */}
      {step === 1 && (
        <form className="rfq-form" onSubmit={onStep1Submit}>
          <section className="rfq-section">
            <h2>Tipo de operación</h2>
            <div className="rfq-row">
              <label>
                Tipo <span className="req-mark">*</span>
                <select
                  value={operationType}
                  onChange={(e) => handleOpChange(e.target.value as OperationType)}
                  required
                >
                  {OPERATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Cantidad / Volumen
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="1"
                />
              </label>
            </div>
          </section>

          <section className="rfq-section">
            <h2>Carga</h2>
            <div className="rfq-row">
              <label>
                Tipo de carga
                <input
                  type="text"
                  value={cargoType}
                  onChange={(e) => setCargoType(e.target.value)}
                  placeholder="Contenedores, carga suelta, vehículos…"
                />
              </label>
              <label>
                Cantidad de bultos / piezas
                <input
                  type="text"
                  value={cargoCount}
                  onChange={(e) => setCargoCount(e.target.value)}
                  placeholder="Ej: 20 contenedores 20'"
                />
              </label>
            </div>
            <div className="rfq-row">
              <label>
                Origen
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Puerto, ciudad o país de origen"
                />
              </label>
              <label>
                Destino
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Puerto, ciudad o destino final"
                />
              </label>
            </div>
          </section>

          <section className="rfq-section">
            <h2>Notas adicionales</h2>
            <label>
              Instrucciones especiales o requerimientos
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Fechas requeridas, condiciones especiales, observaciones para el agente…"
              />
            </label>
          </section>

          <div className="rfq-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={!service}>
              Continuar → Documentos
            </button>
          </div>
        </form>
      )}

      {/* ── STEP 2: Documentos ─────────────────────────────────────────── */}
      {step === 2 && (
        <div className="rfq-form">
          <section className="rfq-section">
            <h2>Documentos requeridos</h2>
            {fileEntries.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--dp-muted)', fontSize: '0.9rem' }}>
                Este servicio no requiere documentos para iniciar la solicitud.
              </p>
            ) : (
              <>
                <p style={{ margin: '0 0 16px', color: 'var(--dp-muted)', fontSize: '0.9rem' }}>
                  Los marcados como <strong>Req.</strong> son obligatorios para enviar la solicitud.
                </p>
                <DocUploader entries={fileEntries} onChange={setFileEntries} />
              </>
            )}
          </section>

          {!canProceedStep2 && (
            <div className="inline-error">
              Faltan {requiredMissing.length} documento{requiredMissing.length > 1 ? 's' : ''} obligatorio{requiredMissing.length > 1 ? 's' : ''}:{' '}
              {requiredMissing.map((e) => e.spec.label).join(', ')}.
            </div>
          )}

          <div className="rfq-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
              ← Atrás
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canProceedStep2}
              onClick={onStep2Next}
            >
              Continuar → Revisar
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Revisar + Enviar ───────────────────────────────────── */}
      {step === 3 && (
        <div className="rfq-form">
          <section className="rfq-section">
            <h2>Operación</h2>
            <div className="rfq-review-grid">
              <span className="rfq-review-key">Tipo</span>
              <span className="rfq-review-val">{OP_LABEL[operationType]}</span>
              <span className="rfq-review-key">Cantidad</span>
              <span className="rfq-review-val">{quantity}</span>
              {cargoType && <>
                <span className="rfq-review-key">Carga</span>
                <span className="rfq-review-val">{cargoType} — {cargoCount}</span>
              </>}
              {origin && <>
                <span className="rfq-review-key">Origen</span>
                <span className="rfq-review-val">{origin}</span>
              </>}
              {destination && <>
                <span className="rfq-review-key">Destino</span>
                <span className="rfq-review-val">{destination}</span>
              </>}
              {notes && <>
                <span className="rfq-review-key">Notas</span>
                <span className="rfq-review-val">{notes}</span>
              </>}
            </div>
          </section>

          <section className="rfq-section">
            <h2>Política de pago</h2>
            <div className="rfq-review-grid">
              <span className="rfq-review-key">Modalidad</span>
              <span className="rfq-review-val">{getPaymentPolicyLabel(paymentPolicy)}</span>
              <span className="rfq-review-key">Hitos</span>
              <span className="rfq-review-val">{getPaymentPolicySummary(paymentPolicy)}</span>
            </div>
          </section>

          <section className="rfq-section">
            <h2>Documentos a adjuntar</h2>
            <div className="doc-list-mini">
              {fileEntries.filter((e) => e.file).map((e) => (
                <div key={e.spec.type} className="doc-list-mini-item">
                  <span>📄</span>
                  <strong>{e.spec.label}</strong>
                  <span style={{ color: 'var(--dp-muted)' }}>— {e.file!.name}</span>
                </div>
              ))}
              {fileEntries.filter((e) => !e.file && e.spec.required).length === 0 &&
                fileEntries.filter((e) => e.file).length === 0 && (
                <p style={{ color: 'var(--dp-muted)', fontSize: '0.88rem' }}>
                  No se adjuntaron documentos opcionales.
                </p>
              )}
            </div>
          </section>

          {serverError && <div className="inline-error">{serverError}</div>}

          {uploading && (
            <div className="rfq-upload-progress">
              ⏳ Subiendo documentos, por favor espera…
            </div>
          )}

          <div className="rfq-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(2)} disabled={isSubmitting}>
              ← Atrás
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSubmitting || !service}
              onClick={onSubmit}
            >
              {isSubmitting ? 'Enviando…' : 'Enviar solicitud al agente →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
