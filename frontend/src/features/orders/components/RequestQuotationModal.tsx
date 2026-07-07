import { FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRequestQuotation } from '../orders.hooks';
import { useServiceBySlug } from '@/features/catalog/catalog.hooks';
import { ordersApi } from '../orders.api';
import type { OperationType } from '../orders.api';
import { DocUploader, type FileEntry } from './DocUploader';

interface Props {
  serviceSlug: string;
  providerId:  string;
  onClose:     () => void;
}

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

export function RequestQuotationModal({ serviceSlug, providerId, onClose }: Props) {
  const navigate = useNavigate();
  const { data: service, isLoading } = useServiceBySlug(serviceSlug);
  const requestMutation = useRequestQuotation();

  // ── Step state ────────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>(1);

  // Step 1
  const [operationType, setOperationType] = useState<OperationType>('import');
  const [quantity,      setQuantity]      = useState('1');
  const [cargoType,     setCargoType]     = useState('');
  const [cargoCount,    setCargoCount]    = useState('');
  const [origin,        setOrigin]        = useState('');
  const [destination,   setDestination]   = useState('');
  const [notes,         setNotes]         = useState('');

  // Step 2 documents come from the service configuration, not a static import/export template.
  const [fileEntries, setFileEntries] = useState<FileEntry[]>([]);

  useEffect(() => {
    if (!service?.docInputs) return;
    setFileEntries(
      [...service.docInputs]
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((d) => ({ spec: { type: d.typeKey, label: d.label, required: d.required }, file: null })),
    );
  }, [service?.id, service?.docInputs]);

  const handleOpChange = (op: OperationType) => {
    setOperationType(op);
  };

  // Submit state
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploading,   setUploading]   = useState(false);

  const requiredMissing  = fileEntries.filter((e) => e.spec.required && !e.file);
  const canProceedStep2  = requiredMissing.length === 0;
  const isSubmitting     = requestMutation.isPending || uploading;

  // ── ESC key to close ─────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isSubmitting, onClose]);

  // ── Scroll modal to top when step changes ────────────────────────────────
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const onStep1Submit = (e: FormEvent) => { e.preventDefault(); setStep(2); };
  const onStep2Next   = () => { if (canProceedStep2) setStep(3); };

  const onSubmit = async () => {
    setServerError(null);
    if (!service) return;

    try {
      const quotation = await new Promise<{ id: string }>((resolve, reject) => {
        requestMutation.mutate(
          {
            serviceId:    service.id,
            providerId:   providerId || service.providerId,
            operationType,
            quantity:     parseFloat(quantity) || 1,
            notes:        notes || undefined,
            cargoSummary: cargoType ? { type: cargoType, count: cargoCount } : undefined,
            origin:       origin      ? { location: origin }      : undefined,
            destination:  destination ? { location: destination } : undefined,
          },
          {
            onSuccess: (q) => resolve(q as { id: string }),
            onError:   (err: any) => reject(err),
          },
        );
      });

      const filesToUpload = fileEntries.filter((e) => e.file !== null);
      if (filesToUpload.length > 0) {
        setUploading(true);
        const uploadErrors: string[] = [];
        for (const entry of filesToUpload) {
          try {
            await ordersApi.uploadQuotationDocument(
              quotation.id, entry.file!, entry.spec.type, entry.spec.label,
            );
          } catch {
            uploadErrors.push(entry.spec.label);
          }
        }
        setUploading(false);
        onClose();
        if (uploadErrors.length > 0) {
          navigate(
            `/dashboard/quotations/${quotation.id}?uploadError=${encodeURIComponent(uploadErrors.join(', '))}`,
            { replace: true },
          );
          return;
        }
      } else {
        onClose();
      }
      navigate(`/dashboard/quotations/${quotation.id}`, { replace: true });
    } catch (err: any) {
      setUploading(false);
      const msg = err?.response?.data?.message;
      setServerError(
        typeof msg === 'string' ? msg
        : Array.isArray(msg)   ? msg[0]
        : 'Error al crear la solicitud. Verifica tu sesión e intenta de nuevo.',
      );
    }
  };

  const providerName = service?.provider?.tradeName || service?.provider?.legalName || 'Proveedor';

  // ── Modal shell ───────────────────────────────────────────────────────────
  return (
    <div
      className="dp-modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Solicitar cotización"
    >
      <div
        style={{
          background: '#fff', borderRadius: 16, width: '100%', maxWidth: 660,
          maxHeight: '92vh', display: 'flex', flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          margin: '0 16px',
        }}
      >
        {/* ── Modal header ──────────────────────────────────────────────────── */}
        <div style={{
          padding: '20px 24px 16px', borderBottom: '1px solid var(--dp-border-low)',
          display: 'flex', alignItems: 'flex-start', gap: 12, flexShrink: 0,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, color: 'var(--dp-orange)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Solicitar cotización
            </p>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--dp-navy)', lineHeight: 1.2 }}>
              {isLoading ? '…' : (service?.name ?? 'Servicio logístico')}
            </h2>
            {!isLoading && service && (
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--dp-muted)' }}>
                {providerName} · {service.category?.name}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => { if (!isSubmitting) onClose(); }}
            style={{
              flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--dp-muted)', borderRadius: 8, padding: 6, lineHeight: 1,
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--dp-surface-low)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            aria-label="Cerrar"
            disabled={isSubmitting}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 22 }}>close</span>
          </button>
        </div>

        {/* ── Step indicator ─────────────────────────────────────────────────── */}
        <div className="rfq-stepper" style={{ padding: '16px 24px 0', flexShrink: 0 }}>
          {([1, 2, 3] as Step[]).map((s, i) => (
            <div key={s} style={{ display: 'contents' }}>
              <div className={`rfq-step ${step === s ? 'rfq-step--active' : ''} ${step > s ? 'rfq-step--done' : ''}`}>
                <div className="rfq-step-circle">{step > s ? '✓' : s}</div>
                <span className="rfq-step-label">{STEP_LABELS[s]}</span>
              </div>
              {i < 2 && <div className="rfq-step-connector" />}
            </div>
          ))}
        </div>

        {/* ── Scrollable body ────────────────────────────────────────────────── */}
        <div ref={bodyRef} style={{ overflowY: 'auto', flex: 1, padding: '0 24px' }}>

          {/* STEP 1: Datos de operación */}
          {step === 1 && (
            <form className="rfq-form" style={{ padding: '20px 0' }} onSubmit={onStep1Submit}>
              <section className="rfq-section">
                <h2>Tipo de operación</h2>
                <div className="rfq-row">
                  <label>
                    Tipo <span className="req-mark">*</span>
                    <select value={operationType} onChange={(e) => handleOpChange(e.target.value as OperationType)} required>
                      {OPERATION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </label>
                  <label>
                    Cantidad / Volumen
                    <input type="number" min="0.01" step="0.01" value={quantity}
                      onChange={(e) => setQuantity(e.target.value)} placeholder="1" />
                  </label>
                </div>
              </section>

              <section className="rfq-section">
                <h2>Carga</h2>
                <div className="rfq-row">
                  <label>
                    Tipo de carga
                    <input type="text" value={cargoType} onChange={(e) => setCargoType(e.target.value)}
                      placeholder="Contenedores, carga suelta, vehículos…" />
                  </label>
                  <label>
                    Cantidad de bultos / piezas
                    <input type="text" value={cargoCount} onChange={(e) => setCargoCount(e.target.value)}
                      placeholder="Ej: 20 contenedores 20'" />
                  </label>
                </div>
                <div className="rfq-row">
                  <label>
                    Origen
                    <input type="text" value={origin} onChange={(e) => setOrigin(e.target.value)}
                      placeholder="Puerto, ciudad o país de origen" />
                  </label>
                  <label>
                    Destino
                    <input type="text" value={destination} onChange={(e) => setDestination(e.target.value)}
                      placeholder="Puerto, ciudad o destino final" />
                  </label>
                </div>
              </section>

              <section className="rfq-section">
                <h2>Notas adicionales</h2>
                <label>
                  Instrucciones especiales o requerimientos
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
                    placeholder="Fechas requeridas, condiciones especiales, observaciones para el agente…" />
                </label>
              </section>

              <div className="rfq-actions">
                <button type="button" className="btn btn-ghost" onClick={() => { if (!isSubmitting) onClose(); }}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={!service || isLoading}>
                  Continuar → Documentos
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Documentos */}
          {step === 2 && (
            <div className="rfq-form" style={{ padding: '20px 0' }}>
              <section className="rfq-section">
                <h2>Documentos requeridos por el servicio</h2>
                {fileEntries.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--dp-muted)', fontSize: '0.9rem' }}>
                    Este servicio no tiene documentos configurados para iniciar la solicitud.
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
                <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>← Atrás</button>
                <button type="button" className="btn btn-primary" disabled={!canProceedStep2} onClick={onStep2Next}>
                  Continuar → Revisar
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Revisar + Enviar */}
          {step === 3 && (
            <div className="rfq-form" style={{ padding: '20px 0' }}>
              <section className="rfq-section">
                <h2>Operación</h2>
                <div className="rfq-review-grid">
                  <span className="rfq-review-key">Tipo</span>
                  <span className="rfq-review-val">{OP_LABEL[operationType]}</span>
                  <span className="rfq-review-key">Cantidad</span>
                  <span className="rfq-review-val">{quantity}</span>
                  {cargoType && <>
                    <span className="rfq-review-key">Carga</span>
                    <span className="rfq-review-val">{cargoType}{cargoCount ? ` — ${cargoCount}` : ''}</span>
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
                <h2>Documentos a adjuntar</h2>
                <div className="doc-list-mini">
                  {fileEntries.filter((e) => e.file).map((e) => (
                    <div key={e.spec.type} className="doc-list-mini-item">
                      <span className="material-symbols-outlined" style={{ fontSize: 15, color: 'var(--dp-orange)' }}>description</span>
                      <strong>{e.spec.label}</strong>
                      <span style={{ color: 'var(--dp-muted)', fontSize: 12 }}>— {e.file!.name}</span>
                    </div>
                  ))}
                  {fileEntries.filter((e) => e.file).length === 0 && (
                    <p style={{ color: 'var(--dp-muted)', fontSize: '0.88rem' }}>
                      No se adjuntaron documentos opcionales.
                    </p>
                  )}
                </div>
              </section>

              {serverError && <div className="inline-error">{serverError}</div>}

              {uploading && (
                <div className="rfq-upload-progress">
                  <span className="material-symbols-outlined" style={{ fontSize: 16, animation: 'dp-spin 0.8s linear infinite', display: 'inline-block' }}>progress_activity</span>
                  Subiendo documentos, por favor espera…
                </div>
              )}

              <div className="rfq-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(2)} disabled={isSubmitting}>
                  ← Atrás
                </button>
                <button type="button" className="btn btn-primary" disabled={isSubmitting || !service} onClick={onSubmit}>
                  {isSubmitting ? 'Enviando…' : 'Enviar solicitud al agente →'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
