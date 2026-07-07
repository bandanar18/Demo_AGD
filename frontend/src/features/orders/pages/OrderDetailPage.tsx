import { useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAcceptQuotation, useConfirmQuotationPayment, useDocumentRequirements, useQuotationById, useQuotationDocuments, useQuotationPayments, useQuotationProcessStatuses, useRegisterQuotationPayment, useUpdateQuotationDocumentStatus, useUpdateQuotationPrice, useUpdateQuotationProcessStatus, useUploadQuotationDocument } from '../orders.hooks';
import type { DocumentRequirement, ProcessStatus, QuotationDocument, QuotationState } from '../orders.api';
import { assetUrl } from '@/lib/api/client';
import { ChatPanel } from '@/features/chat/ChatPanel';
import { useAuthStore } from '@/lib/auth/auth.store';
import { isFinalClientUser } from '@/lib/auth/access';
import { getPaymentPolicyLabel, getPaymentPolicySummary, type PaymentPolicy } from '@/features/catalog/payment-policy';

function getStageIndex(state: QuotationState, docsCount: number, stagesLength: number): number {
  const last = Math.max(stagesLength - 1, 0);
  if (state === 'accepted') return last;
  if (state === 'sent') return Math.min(Math.max(last - 1, 0), 2);
  return docsCount > 0 ? Math.min(1, last) : 0;
}

function getStageIcon(stage: ProcessStatus, index: number) {
  if (stage.isFinal) return 'verified';
  if (stage.statusKey.includes('document') || stage.label.toLowerCase().includes('document')) return 'find_in_page';
  if (stage.statusKey.includes('quote') || stage.label.toLowerCase().includes('propuesta')) return 'request_quote';
  if (index === 0) return 'send';
  return 'radio_button_checked';
}

// ─── Label / class maps ───────────────────────────────────────────────────────
const STATE_LABELS: Record<string, string> = {
  draft:     'Borrador',
  requested: 'En revisión',
  sent:      'Cotizada',
  accepted:  'Aceptada',
  rejected:  'Rechazada',
  expired:   'Expirada',
  cancelled: 'Cancelada',
};
const STATE_CLS: Record<string, string> = {
  draft:     'dp-badge--neutral',
  requested: 'dp-badge--warning',
  sent:      'dp-badge--info',
  accepted:  'dp-badge--success',
  rejected:  'dp-badge--error',
  expired:   'dp-badge--neutral',
  cancelled: 'dp-badge--neutral',
};
const OP_LABELS: Record<string, string> = {
  import:         'Importación',
  export:         'Exportación',
  transit:        'Tránsito',
  reexport:       'Re-exportación',
  bonded_storage: 'Depósito aduanero',
};
const DOC_STATUS_CLS: Record<string, string> = {
  uploaded: 'dp-badge--warning',
  approved: 'dp-badge--success',
  rejected: 'dp-badge--error',
};
const DOC_STATUS_LABEL: Record<string, string> = {
  uploaded: 'En revisión',
  approved: 'Aprobado',
  rejected: 'Rechazado',
};

// ─── DocRow ───────────────────────────────────────────────────────────────────
function DocRow({ spec, uploaded, quotationId, canUpload, canReview }: {
  spec: DocumentRequirement;
  uploaded?: QuotationDocument;
  quotationId: string;
  canUpload: boolean;
  canReview: boolean;
}) {
  const inputRef  = useRef<HTMLInputElement>(null);
  const uploadMut = useUploadQuotationDocument();
  const reviewMut = useUpdateQuotationDocumentStatus();
  const isRejected = uploaded?.status === 'rejected';
  const showUpload = canUpload && (!uploaded || isRejected);
  const uploadError = uploadMut.error as { response?: { data?: { message?: string } }; message?: string } | null;
  const reviewError = reviewMut.error as { response?: { data?: { message?: string } }; message?: string } | null;

  const handleFile = (file: File) => {
    uploadMut.mutate({ quotationId, file, docType: spec.type, docLabel: spec.label });
  };

  const approve = () => {
    if (!uploaded) return;
    reviewMut.mutate({ quotationId, docId: uploaded.id, status: 'approved' });
  };

  const reject = () => {
    if (!uploaded) return;
    const rejectionReason = window.prompt('Motivo del rechazo del documento:');
    if (!rejectionReason?.trim()) return;
    reviewMut.mutate({ quotationId, docId: uploaded.id, status: 'rejected', rejectionReason: rejectionReason.trim() });
  };

  const iconName  = !uploaded ? 'radio_button_unchecked'
    : uploaded.status === 'approved' ? 'check_circle'
    : uploaded.status === 'rejected' ? 'cancel'
    : 'pending';
  const iconColor = !uploaded ? 'var(--dp-border)'
    : uploaded.status === 'approved' ? 'var(--dp-success)'
    : uploaded.status === 'rejected' ? 'var(--dp-error)'
    : 'var(--dp-warning)';

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--dp-border-low)' }}>
      <span className="material-symbols-outlined" style={{ fontSize: 20, flexShrink: 0, color: iconColor, marginTop: 1 }}>
        {iconName}
      </span>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--dp-text)' }}>{spec.label}</span>
          {spec.required && (
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.06em', color: 'var(--dp-orange)', textTransform: 'uppercase' }}>
              REQ
            </span>
          )}
        </div>
        {uploaded ? (
          <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 3 }}>
            {uploaded.originalName} · {(uploaded.fileSize / 1024).toFixed(0)} KB
            · {new Date(uploaded.createdAt).toLocaleDateString('es-VE')}
          </div>
        ) : (
          <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 3, fontStyle: 'italic' }}>
            No adjuntado{spec.required ? ' — requerido para procesar' : ''}
          </div>
        )}
        {isRejected && uploaded?.rejectionReason && (
          <div style={{ fontSize: 11, color: 'var(--dp-error)', marginTop: 4, background: 'var(--dp-error-bg)', borderRadius: 5, padding: '3px 8px', display: 'inline-block' }}>
            Motivo: {uploaded.rejectionReason}
          </div>
        )}
        {uploadError && (
          <div style={{ fontSize: 11, color: 'var(--dp-error)', marginTop: 4 }}>
            {uploadError.response?.data?.message ?? uploadError.message ?? 'No se pudo subir el archivo'}
          </div>
        )}
        {reviewError && (
          <div style={{ fontSize: 11, color: 'var(--dp-error)', marginTop: 4 }}>
            {reviewError.response?.data?.message ?? reviewError.message ?? 'No se pudo actualizar el estado del documento'}
          </div>
        )}
      </div>

      {uploaded && (
        <span className={`dp-badge ${DOC_STATUS_CLS[uploaded.status] ?? 'dp-badge--neutral'}`} style={{ flexShrink: 0 }}>
          {DOC_STATUS_LABEL[uploaded.status] ?? uploaded.status}
        </span>
      )}

      {uploaded && (
        <a
          href={assetUrl(uploaded.url)}
          target="_blank"
          rel="noopener noreferrer"
          title="Descargar documento"
          style={{ flexShrink: 0, color: 'var(--dp-navy)', display: 'flex', alignItems: 'center' }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
        </a>
      )}

      {showUpload && (
        <>
          <input
            ref={inputRef}
            type="file"
            style={{ display: 'none' }}
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploadMut.isPending}
            style={{
              flexShrink: 0, background: 'none', border: '1px solid var(--dp-navy)',
              borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 700,
              color: 'var(--dp-navy)', cursor: 'pointer', fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', gap: 4,
              opacity: uploadMut.isPending ? 0.6 : 1,
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>upload</span>
            {uploadMut.isPending ? 'Subiendo…' : isRejected ? 'Resubir' : 'Subir'}
          </button>
        </>
      )}

      {canReview && uploaded && (
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="dp-btn dp-btn--primary dp-btn--sm"
            disabled={reviewMut.isPending || uploaded.status === 'approved'}
            onClick={approve}
          >
            Aprobar
          </button>
          <button
            type="button"
            className="dp-btn dp-btn--danger-ghost dp-btn--sm"
            disabled={reviewMut.isPending || uploaded.status === 'rejected'}
            onClick={reject}
          >
            Rechazar
          </button>
        </div>
      )}
    </div>
  );
}

function ExtraDocRow({ doc, quotationId, canReview }: { doc: QuotationDocument; quotationId: string; canReview: boolean }) {
  const reviewMut = useUpdateQuotationDocumentStatus();
  const iconName  = doc.status === 'approved' ? 'check_circle' : doc.status === 'rejected' ? 'cancel' : 'pending';
  const iconColor = doc.status === 'approved' ? 'var(--dp-success)' : doc.status === 'rejected' ? 'var(--dp-error)' : 'var(--dp-warning)';

  const approve = () => reviewMut.mutate({ quotationId, docId: doc.id, status: 'approved' });
  const reject = () => {
    const rejectionReason = window.prompt('Motivo del rechazo del documento:');
    if (!rejectionReason?.trim()) return;
    reviewMut.mutate({ quotationId, docId: doc.id, status: 'rejected', rejectionReason: rejectionReason.trim() });
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--dp-border-low)' }}>
      <span className="material-symbols-outlined" style={{ fontSize: 20, flexShrink: 0, color: iconColor }}>{iconName}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dp-text)' }}>{doc.docLabel}</div>
        <div style={{ fontSize: 11, color: 'var(--dp-muted)', marginTop: 3 }}>{doc.originalName} · {(doc.fileSize / 1024).toFixed(0)} KB</div>
        {doc.status === 'rejected' && doc.rejectionReason && (
          <div style={{ fontSize: 11, color: 'var(--dp-error)', marginTop: 4 }}>Motivo: {doc.rejectionReason}</div>
        )}
      </div>
      <span className={`dp-badge ${DOC_STATUS_CLS[doc.status] ?? 'dp-badge--neutral'}`}>{DOC_STATUS_LABEL[doc.status] ?? doc.status}</span>
      <a href={assetUrl(doc.url)} target="_blank" rel="noopener noreferrer" title="Descargar" style={{ color: 'var(--dp-navy)', display: 'flex', alignItems: 'center' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
      </a>
      {canReview && (
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button className="dp-btn dp-btn--primary dp-btn--sm" type="button" disabled={reviewMut.isPending || doc.status === 'approved'} onClick={approve}>Aprobar</button>
          <button className="dp-btn dp-btn--danger-ghost dp-btn--sm" type="button" disabled={reviewMut.isPending || doc.status === 'rejected'} onClick={reject}>Rechazar</button>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function OrderDetailPage() {
  const { id }             = useParams<{ id: string }>();
  const navigate           = useNavigate();
  const [searchParams]     = useSearchParams();
  const uploadError        = searchParams.get('uploadError');
  const user               = useAuthStore((s) => s.user);

  const { data: quotation, isLoading, error } = useQuotationById(id ?? '');
  const { data: docs = [], isLoading: isLoadingDocs } = useQuotationDocuments(id ?? '');
  const { data: payments = [] } = useQuotationPayments(id);
  const { data: documentRequirements = [], isLoading: isLoadingRequirements } = useDocumentRequirements(id, quotation?.operationType);
  const { data: processStatuses = [] } = useQuotationProcessStatuses(id);
  const accept             = useAcceptQuotation();
  const registerPayment    = useRegisterQuotationPayment();
  const confirmPayment     = useConfirmQuotationPayment();
  const updatePrice        = useUpdateQuotationPrice();
  const updateProcessStatus = useUpdateQuotationProcessStatus();
  const [accepted, setAccepted]       = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmPaymentError, setConfirmPaymentError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [cardName, setCardName] = useState('Cliente Demo');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/30');
  const [cardCvc, setCardCvc] = useState('123');
  const [quotePrices, setQuotePrices] = useState<Record<string, string>>({});
  const [quoteMessage, setQuoteMessage] = useState<string | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  if (isLoading) return (
    <div className="dp-page">
      <div className="dp-loading"><div className="dp-loading-spinner" /><p>Cargando cotización…</p></div>
    </div>
  );

  if (error || !quotation) return (
    <div className="dp-page">
      <div className="dp-empty" style={{ minHeight: 300 }}>
        <span className="material-symbols-outlined">search_off</span>
        <h3>Cotización no encontrada</h3>
        <button className="dp-btn dp-btn--ghost" type="button" onClick={() => navigate('/dashboard/quotations/client')}>
          Ver mis cotizaciones
        </button>
      </div>
    </div>
  );

  const currentState = accepted ? 'accepted' : quotation.state as QuotationState;
  const isTerminal   = ['rejected', 'expired', 'cancelled'].includes(currentState);
  const stages       = processStatuses.length > 0 ? processStatuses : [
    { statusKey: 'request_sent', label: 'Solicitud enviada', color: 'green', isFinal: false, sortOrder: 0 },
    { statusKey: 'document_review', label: 'Revision documental', color: 'blue', isFinal: false, sortOrder: 1 },
    { statusKey: 'proposal_sent', label: 'Propuesta recibida', color: 'blue', isFinal: false, sortOrder: 2 },
    { statusKey: 'service_confirmed', label: 'Servicio confirmado', color: 'blue', isFinal: true, sortOrder: 3 },
  ];
  const persistedStageIdx = quotation.currentProcessStatusKey
    ? stages.findIndex((stage) => stage.statusKey === quotation.currentProcessStatusKey)
    : -1;
  const stageIdx     = isTerminal ? 0 : persistedStageIdx >= 0 ? persistedStageIdx : getStageIndex(currentState, docs.length, stages.length);
  const canAccept    = currentState === 'sent' && isFinalClientUser(user) && String(quotation.clientPartnerId) === String((user as any)?.partner_id);
  const total        = parseFloat(quotation.amountTotal);
  const paymentPolicies = quotation.lines
    .map((line) => line.paymentPolicy ?? (line.conditions?.paymentPolicy as PaymentPolicy | null | undefined))
    .filter((policy): policy is PaymentPolicy => Boolean(policy));
  const primaryPaymentPolicy = paymentPolicies[0] ?? null;
  const firstInstallment = primaryPaymentPolicy?.schedule?.[0] ?? { percent: 100, trigger: 'start' };
  const initialPaymentAmount = Number.isFinite(total) ? total * (Number(firstInstallment.percent) / 100) : 0;
  const paymentEnabled = currentState === 'accepted' && total > 0;
  const roles        = user?.roles?.map((role) => role.toLowerCase()) ?? [];
  const canManageService = roles.some((role) =>
    /superadmin|admin|admin_funcional|provider|proveedor|customs_agent|agente_aduanal|aduana|aduanal|operator|backoffice|carrier|transportista|transporte|driver|dispatcher/.test(role),
  );
  const canManageProcessStatus = canManageService;
  const canQuotePrice = canManageService && ['requested', 'sent'].includes(currentState);

  // Document index by type
  const docByType: Record<string, QuotationDocument> = {};
  docs.forEach((d) => { docByType[d.docType] = d; });

  const requiredSpecs  = documentRequirements;
  const requiredTypes  = new Set(requiredSpecs.map((s) => s.type));
  const extraDocs      = docs.filter((d) => !requiredTypes.has(d.docType));

  // Separación por parte responsable: el cliente solo sube sus insumos; los
  // entregables del agente aduanal los sube el staff, el cliente solo los consulta.
  const isClientUser   = isFinalClientUser(user);
  const clientSpecs    = requiredSpecs.filter((s) => (s.party ?? 'client') === 'client');
  const agentSpecs     = requiredSpecs.filter((s) => s.party === 'agent');
  const baseUploadable = !isTerminal && currentState !== 'accepted';
  const canUploadClientDocs = baseUploadable;            // cliente o staff aportan insumos
  const canUploadAgentDocs  = canManageService && !isTerminal; // solo el staff/agente

  const approvedCount  = docs.filter((d) => d.status === 'approved').length;
  const docPct         = docs.length > 0 ? Math.round((approvedCount / docs.length) * 100) : 0;

  const onAccept = () => {
    setAcceptError(null);
    accept.mutate(
      { id: quotation.id },
      {
        onSuccess: () => {
          setAccepted(true);
        },
        onError: (err: any) =>
          setAcceptError(err?.response?.data?.message ?? 'Error al aceptar'),
      },
    );
  };

  const onRegisterPayment = () => {
    setPaymentError(null);
    setPaymentMessage(null);
    const normalizedCard = cardNumber.replace(/\s+/g, '');
    if (!cardName.trim() || normalizedCard.length < 12 || !cardExpiry.trim() || cardCvc.trim().length < 3) {
      setPaymentError('Completa los datos de la tarjeta de prueba.');
      return;
    }
    registerPayment.mutate(
      {
        id: quotation.id,
        payload: {
          paymentMethod: 'card',
          referenceNumber: `SIM-${normalizedCard.slice(-4)}`,
          notes: `Pago inicial simulado ${firstInstallment.percent}%`,
          simulated: true,
        },
      },
      {
        onSuccess: (payment) => {
          setShowPaymentModal(false);
          setPaymentMessage(`Pago enviado por ${payment.currency} ${Number(payment.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}. Queda pendiente de confirmación del agente.`);
        },
        onError: (err: any) => setPaymentError(err?.response?.data?.message ?? 'No se pudo registrar el pago.'),
      },
    );
  };

  const onConfirmPayment = (paymentId: string) => {
    setConfirmPaymentError(null);
    confirmPayment.mutate(
      { id: quotation.id, paymentId },
      { onError: (err: any) => setConfirmPaymentError(err?.response?.data?.message ?? 'No se pudo confirmar el pago.') },
    );
  };

  const onSendQuote = () => {
    setQuoteError(null);
    setQuoteMessage(null);
    const pricedLines = quotation.lines.map((line) => {
      const raw = quotePrices[line.id] ?? (parseFloat(line.unitPrice) > 0 ? line.unitPrice : '');
      const unitPrice = parseFloat(raw);
      return { lineId: line.id, unitPrice, taxAmount: parseFloat(line.taxAmount) || 0, conditions: line.conditions ?? {} };
    });
    if (pricedLines.length === 0 || pricedLines.some((line) => !Number.isFinite(line.unitPrice) || line.unitPrice <= 0)) {
      setQuoteError('Indica un precio mayor a 0 para cada línea del servicio.');
      return;
    }
    updatePrice.mutate(
      { id: quotation.id, payload: { lines: pricedLines } },
      {
        onSuccess: () => setQuoteMessage('Cotización enviada al cliente. Ahora podrá aceptarla y registrar el pago inicial.'),
        onError: (err: any) => setQuoteError(err?.response?.data?.message ?? 'No se pudo enviar la cotización.'),
      },
    );
  };

  const changeProcessStatus = (nextStatusKey: string) => {
    setStatusError(null);
    updateProcessStatus.mutate(
      { id: quotation.id, statusKey: nextStatusKey },
      { onError: (err: any) => setStatusError(err?.response?.data?.message ?? 'No se pudo cambiar el estado.') },
    );
  };

  return (
    <div className="dp-page">
      <button
        className="dp-btn dp-btn--link"
        type="button"
        onClick={() => navigate('/dashboard/quotations/client')}
        style={{ marginBottom: 20, padding: 0, fontWeight: 600 }}
      >
        ← Mis cotizaciones
      </button>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">
            {OP_LABELS[quotation.operationType] ?? quotation.operationType}
            {' · '}
            {new Date(quotation.createdAt).toLocaleDateString('es-VE')}
          </span>
          <h1 className="dp-title" style={{ fontFamily: 'monospace' }}>{quotation.quotationNumber}</h1>
          <div className="dp-divider" />
        </div>
        <span className={`dp-badge ${STATE_CLS[currentState] ?? 'dp-badge--neutral'}`} style={{ fontSize: 13, padding: '6px 16px' }}>
          {STATE_LABELS[currentState] ?? currentState}
        </span>
      </div>

      {/* Upload error carry-over */}
      {uploadError && (
        <div className="dp-alert dp-alert--warning" style={{ marginBottom: 20 }}>
          <span className="material-symbols-outlined">warning</span>
          <div>
            Algunos archivos no se pudieron subir al crear la solicitud:{' '}
            <strong>{decodeURIComponent(uploadError)}</strong>.
            Puedes resubirlos desde esta página.
          </div>
        </div>
      )}

      {/* ── Stage stepper ────────────────────────────────────────────────────── */}
      {!isTerminal ? (
        <div className="dp-card" style={{ marginBottom: 24, padding: '20px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto', paddingBottom: 4 }}>
            {stages.map((stage, i) => {
              const done   = i < stageIdx;
              const active = i === stageIdx;
              return (
                <div key={stage.statusKey} style={{ display: 'flex', alignItems: 'flex-start', flex: i < stages.length - 1 ? 1 : undefined }}>
                  {/* Step */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0, width: 96 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: done ? 'var(--dp-success)' : active ? 'var(--dp-navy)' : 'transparent',
                      border: done || active ? 'none' : '2px solid var(--dp-border)',
                      boxShadow: active ? '0 0 0 4px rgba(0,35,111,0.10)' : 'none',
                      transition: 'all 0.2s',
                    }}>
                      {done ? (
                        <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#fff' }}>check</span>
                      ) : (
                        <span className="material-symbols-outlined" style={{ fontSize: 20, color: active ? '#fff' : 'var(--dp-muted)' }}>
                          {getStageIcon(stage, i)}
                        </span>
                      )}
                    </div>
                    <span style={{
                      fontSize: 11, fontWeight: 700, textAlign: 'center', lineHeight: 1.3,
                      width: '100%', overflowWrap: 'break-word', wordBreak: 'break-word', hyphens: 'auto',
                      color: done ? 'var(--dp-success)' : active ? 'var(--dp-navy)' : 'var(--dp-muted)',
                    }}>
                      {stage.label}
                    </span>
                  </div>
                  {/* Connector */}
                  {i < stages.length - 1 && (
                    <div style={{
                      flex: 1, height: 2, marginTop: 19, marginBottom: 0,
                      background: done ? 'var(--dp-success)' : 'var(--dp-border)',
                      transition: 'background 0.3s',
                    }} />
                  )}
                </div>
              );
            })}
          </div>
          <p style={{ margin: '16px 0 0', fontSize: 12, color: 'var(--dp-muted)', textAlign: 'center', fontStyle: 'italic' }}>
            {stages[stageIdx]?.isFinal
              ? 'El servicio alcanzo el estado final definido por el agente.'
              : `Estado definido por el agente: ${stages[stageIdx]?.label ?? 'En proceso'}`}
          </p>
          {canManageProcessStatus && !isTerminal && (
            <div style={{ marginTop: 18, borderTop: '1px solid var(--dp-border-low)', paddingTop: 16, display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10, alignItems: 'center' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--dp-muted)', fontWeight: 700 }}>
                Estado operativo del expediente
                <select
                  className="dp-input"
                  value={stages[stageIdx]?.statusKey ?? ''}
                  disabled={updateProcessStatus.isPending}
                  onChange={(e) => changeProcessStatus(e.target.value)}
                  style={{ height: 38, fontSize: 13 }}
                >
                  {stages.map((stage) => (
                    <option key={stage.statusKey} value={stage.statusKey}>{stage.label}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="dp-btn dp-btn--ghost dp-btn--sm"
                disabled={updateProcessStatus.isPending || stageIdx <= 0}
                onClick={() => changeProcessStatus(stages[Math.max(stageIdx - 1, 0)].statusKey)}
              >
                ← Retroceder
              </button>
              <button
                type="button"
                className="dp-btn dp-btn--primary dp-btn--sm"
                disabled={updateProcessStatus.isPending || stageIdx >= stages.length - 1}
                onClick={() => changeProcessStatus(stages[Math.min(stageIdx + 1, stages.length - 1)].statusKey)}
              >
                Adelantar →
              </button>
              {statusError && (
                <div className="dp-alert dp-alert--error" style={{ gridColumn: '1 / -1', marginTop: 2 }}>
                  <span className="material-symbols-outlined">error</span>
                  <span>{statusError}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className={`dp-alert dp-alert--${currentState === 'rejected' ? 'error' : 'neutral'}`} style={{ marginBottom: 24 }}>
          <span className="material-symbols-outlined">
            {currentState === 'rejected' ? 'cancel' : 'info'}
          </span>
          <div>
            <strong>Cotización {STATE_LABELS[currentState]?.toLowerCase()}</strong>
            {currentState === 'rejected' && (
              <p style={{ margin: '4px 0 0', fontSize: 13 }}>
                El agente no pudo procesar esta solicitud. Puedes iniciar una nueva cotización desde el marketplace.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── Main layout 2 columns ────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, alignItems: 'start' }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* ── Documents ──────────────────────────────────────────────────── */}
          <div className="dp-card">
            <div className="dp-card-header">
              <h2 className="dp-card-title">
                <span className="material-symbols-outlined">folder_open</span>
                Documentos del expediente
              </h2>
              {docs.length > 0 && (
                <span style={{ fontSize: 12, color: 'var(--dp-muted)' }}>
                  {approvedCount} / {docs.length} aprobados
                </span>
              )}
            </div>

            {isLoadingDocs || isLoadingRequirements ? (
              <div className="dp-loading" style={{ padding: '20px 0' }}>
                <div className="dp-loading-spinner" style={{ width: 18, height: 18 }} />
                <span style={{ fontSize: 13 }}>Verificando documentos…</span>
              </div>
            ) : (
              <>
                {/* Insumos del cliente */}
                <p className="dp-overline" style={{ marginBottom: 4 }}>
                  Documentos del cliente · {OP_LABELS[quotation.operationType] ?? quotation.operationType}
                </p>
                {clientSpecs.map((spec) => (
                  <DocRow
                    key={spec.type}
                    spec={spec}
                    uploaded={docByType[spec.type]}
                    quotationId={quotation.id}
                    canUpload={canUploadClientDocs}
                    canReview={canManageService}
                  />
                ))}

                {/* Entregables del agente aduanal (el cliente solo consulta) */}
                {agentSpecs.length > 0 && (
                  <>
                    <p className="dp-overline" style={{ marginTop: 20, marginBottom: 4 }}>
                      Entregables del agente aduanal
                    </p>
                    {isClientUser && (
                      <p style={{ fontSize: 11, color: 'var(--dp-muted)', margin: '0 0 6px', fontStyle: 'italic' }}>
                        Estos documentos los emite el agente aduanal. Podrás descargarlos cuando estén disponibles.
                      </p>
                    )}
                    {agentSpecs.map((spec) => (
                      <DocRow
                        key={spec.type}
                        spec={spec}
                        uploaded={docByType[spec.type]}
                        quotationId={quotation.id}
                        canUpload={canUploadAgentDocs}
                        canReview={canManageService}
                      />
                    ))}
                  </>
                )}

                {/* Extra docs uploaded outside the required list */}
                {extraDocs.length > 0 && (
                  <>
                    <p className="dp-overline" style={{ marginTop: 20, marginBottom: 4 }}>
                      Documentos adicionales
                    </p>
                    {extraDocs.map((doc) => <ExtraDocRow key={doc.id} doc={doc} quotationId={quotation.id} canReview={canManageService} />)}
                  </>
                )}

                {docs.length === 0 && (
                  <div className="dp-empty" style={{ padding: '28px 0' }}>
                    <span className="material-symbols-outlined">description</span>
                    <h3>Sin documentos adjuntos</h3>
                    <p>Los documentos subidos durante la solicitud aparecerán aquí una vez procesados.</p>
                  </div>
                )}

                <div style={{ marginTop: 22, borderTop: '1px solid var(--dp-border-low)', paddingTop: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                    <div>
                      <p className="dp-overline" style={{ marginBottom: 4 }}>Conversación documental</p>
                      <h3 style={{ margin: 0, fontSize: 16, color: 'var(--dp-navy)' }}>Ida y vuelta con el agente</h3>
                      <p style={{ margin: '5px 0 0', fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.5 }}>
                        Usa este hilo para aclarar rechazos, pedir correcciones, confirmar entregables o dejar instrucciones del expediente.
                      </p>
                    </div>
                    <span className="dp-badge dp-badge--info" style={{ flexShrink: 0 }}>Chat del expediente</span>
                  </div>
                  <div style={{ height: 420, border: '1px solid var(--dp-border)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
                    <ChatPanel
                      quotationId={parseInt(quotation.id, 10)}
                      quotationRef={quotation.quotationNumber}
                      title="Chat documental"
                      subtitle={`Expediente ${quotation.quotationNumber}`}
                      emptyText="Aún no hay mensajes sobre estos documentos. Escribe la primera aclaratoria o solicitud."
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── Service lines ───────────────────────────────────────────────── */}
          <div className="dp-card">
            <div className="dp-card-header">
              <h2 className="dp-card-title">
                <span className="material-symbols-outlined">receipt_long</span>
                Líneas de Servicio
              </h2>
            </div>

            {canQuotePrice && quotation.lines.length > 0 && (
              <div style={{ marginBottom: 16, padding: 14, border: '1px solid var(--dp-border)', borderRadius: 10, background: 'var(--dp-surface)' }}>
                <p className="dp-overline" style={{ marginBottom: 10 }}>Enviar cotización al cliente</p>
                <div style={{ display: 'grid', gap: 10 }}>
                  {quotation.lines.map((line) => (
                    <label key={line.id} style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 12, alignItems: 'center', fontSize: 13 }}>
                      <span style={{ fontWeight: 700, color: 'var(--dp-text)' }}>Servicio #{line.serviceId.slice(0, 8)}</span>
                      <input
                        className="dp-input"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={quotePrices[line.id] ?? (parseFloat(line.unitPrice) > 0 ? line.unitPrice : '')}
                        onChange={(e) => setQuotePrices((prev) => ({ ...prev, [line.id]: e.target.value }))}
                        placeholder={`Precio ${quotation.currencyCode}`}
                        style={{ height: 38 }}
                      />
                    </label>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                  <button className="dp-btn dp-btn--orange dp-btn--sm" type="button" disabled={updatePrice.isPending} onClick={onSendQuote}>
                    {updatePrice.isPending ? 'Enviando…' : 'Enviar cotización'}
                  </button>
                </div>
                {quoteMessage && <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--dp-success)' }}>{quoteMessage}</p>}
                {quoteError && <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--dp-error)' }}>{quoteError}</p>}
              </div>
            )}

            {quotation.lines.length === 0 ? (
              <div className="dp-empty" style={{ padding: '24px 0' }}>
                <span className="material-symbols-outlined">list_alt</span>
                <h3>Sin líneas aún</h3>
                <p>El proveedor añadirá los precios y condiciones al responder tu solicitud.</p>
              </div>
            ) : (
              <div>
                {quotation.lines.map((line) => {
                  const qty      = parseFloat(line.quantity);
                  const price    = parseFloat(line.unitPrice);
                  const subtotal = parseFloat(line.subtotal);
                  const linePaymentPolicy = line.paymentPolicy ?? (line.conditions?.paymentPolicy as PaymentPolicy | null | undefined);
                  return (
                    <div key={line.id} style={{ padding: '11px 0', borderBottom: '1px solid var(--dp-border-low)' }}>
                      <div style={{
                        display: 'grid', gridTemplateColumns: '1fr auto auto auto',
                        gap: 12, alignItems: 'center', fontSize: 14,
                      }}>
                        <span style={{ color: 'var(--dp-text)', fontWeight: 500 }}>
                          Servicio #{line.serviceId.slice(0, 8)}
                        </span>
                        <span style={{ color: 'var(--dp-muted)', fontSize: 13 }}>×{qty}</span>
                        <span style={{ color: 'var(--dp-muted)' }}>
                          {price > 0 ? `${quotation.currencyCode} ${price.toLocaleString()}` : '—'}
                        </span>
                        <strong style={{ color: 'var(--dp-navy)' }}>
                          {subtotal > 0 ? `${quotation.currencyCode} ${subtotal.toLocaleString()}` : 'Pendiente'}
                        </strong>
                      </div>
                      {linePaymentPolicy && (
                        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--dp-muted)' }}>
                          Pago: <strong style={{ color: 'var(--dp-text)' }}>{getPaymentPolicyLabel(linePaymentPolicy)}</strong> · {getPaymentPolicySummary(linePaymentPolicy)}
                        </div>
                      )}
                    </div>
                  );
                })}
                {total > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 24, padding: '14px 0 2px', fontWeight: 700 }}>
                    <span style={{ color: 'var(--dp-muted)' }}>Total estimado</span>
                    <span style={{ fontSize: 18, color: 'var(--dp-navy)' }}>
                      {quotation.currencyCode} {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Accept result banners ───────────────────────────────────────── */}
          {accepted && (
            <div className="dp-alert dp-alert--success">
              <span className="material-symbols-outlined">check_circle</span>
              <div>
                <strong>Orden de servicio creada</strong><br />
                <span style={{ fontSize: 13 }}>
                  Tu cotización fue aceptada. El proveedor recibirá notificación y confirmará la ejecución.
                  Ya puedes registrar el pago inicial según la política del servicio.
                </span>
              </div>
            </div>
          )}
          {currentState === 'accepted' && total > 0 && (
            <div className="dp-card" style={{ borderColor: 'var(--dp-orange)' }}>
              <div className="dp-card-header">
                <h2 className="dp-card-title">
                  <span className="material-symbols-outlined">payments</span>
                  Pago inicial del servicio
                </h2>
              </div>
              <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--dp-muted)', lineHeight: 1.6 }}>
                Según la política <strong>{getPaymentPolicyLabel(primaryPaymentPolicy)}</strong>, debes pagar ahora <strong>{quotation.currencyCode} {initialPaymentAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong> ({firstInstallment.percent}%).
              </p>
              <button className="dp-btn dp-btn--orange" type="button" disabled={registerPayment.isPending} onClick={() => setShowPaymentModal(true)}>
                Pagar ahora con pasarela simulada
              </button>
              {paymentMessage && <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--dp-success)' }}>{paymentMessage}</p>}
              {paymentError && <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--dp-error)' }}>{paymentError}</p>}
            </div>
          )}
          {payments.length > 0 && (
            <div className="dp-card">
              <div className="dp-card-header">
                <h2 className="dp-card-title">
                  <span className="material-symbols-outlined">history</span>
                  Histórico de pagos
                </h2>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {payments.map((payment) => {
                  const isPending = payment.status === 'pending';
                  const statusCls = payment.status === 'confirmed' ? 'dp-badge--success' : isPending ? 'dp-badge--warning' : 'dp-badge--neutral';
                  const statusLabel = payment.status === 'confirmed' ? 'Confirmado' : isPending ? 'Pendiente' : payment.status;
                  return (
                    <div key={payment.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--dp-border-low)' }}>
                      <div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--dp-navy)' }}>{payment.currency} {Number(payment.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                          <span className={`dp-badge ${statusCls}`}>{statusLabel}</span>
                          <span className="dp-badge dp-badge--info">{payment.paymentMethod}</span>
                        </div>
                        <p style={{ margin: '5px 0 0', fontSize: 12, color: 'var(--dp-muted)' }}>
                          Ref. {payment.referenceNumber ?? '—'} · {new Date(payment.createdAt).toLocaleString('es-VE')}
                          {payment.confirmedAt ? ` · confirmado ${new Date(payment.confirmedAt).toLocaleString('es-VE')}` : ''}
                        </p>
                      </div>
                      {canManageService && isPending && (
                        <button
                          type="button"
                          className="dp-btn dp-btn--primary dp-btn--sm"
                          disabled={confirmPayment.isPending}
                          onClick={() => onConfirmPayment(payment.id)}
                        >
                          {confirmPayment.isPending ? 'Confirmando…' : 'Confirmar pago'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {confirmPaymentError && <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--dp-error)' }}>{confirmPaymentError}</p>}
            </div>
          )}
          {acceptError && (
            <div className="dp-alert dp-alert--error">
              <span className="material-symbols-outlined">error</span>
              <span>{acceptError}</span>
            </div>
          )}

          {/* ── Actions ─────────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" className="dp-btn dp-btn--ghost" onClick={() => navigate('/marketplace')}>
              Explorar servicios
            </button>
            {canAccept && (
              <button type="button" className="dp-btn dp-btn--orange" disabled={accept.isPending} onClick={onAccept}>
                {accept.isPending ? 'Procesando…' : 'Aceptar cotización →'}
              </button>
            )}
          </div>
        </div>

        {/* ── Right sidebar ────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Operation info */}
          <div className="dp-card">
            <h3 style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)', letterSpacing: '-0.01em' }}>
              Información de la operación
            </h3>
            <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {([
                ['Tipo de operación', OP_LABELS[quotation.operationType]],
                quotation.cargoSummary?.type && ['Tipo de carga', `${quotation.cargoSummary.type}${quotation.cargoSummary.count ? ` — ${quotation.cargoSummary.count}` : ''}`],
                quotation.origin?.location    && ['Origen',   quotation.origin.location],
                quotation.destination?.location && ['Destino', quotation.destination.location],
                quotation.validUntil && ['Válida hasta', new Date(quotation.validUntil).toLocaleDateString('es-VE')],
                ['Solicitada', new Date(quotation.createdAt).toLocaleDateString('es-VE')],
              ] as Array<[string, string] | false>).filter((x): x is [string, string] => Boolean(x)).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
                  <dt style={{ color: 'var(--dp-muted)', fontWeight: 600, flexShrink: 0 }}>{label}</dt>
                  <dd style={{ margin: 0, color: 'var(--dp-text)', textAlign: 'right' }}>{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {canManageProcessStatus && !isTerminal && (
            <div className="dp-card">
              <h3 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>Estado del servicio</h3>
              <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.45 }}>
                Cambia el punto operativo visible para el cliente.
              </p>
              <select
                className="dp-input"
                value={stages[stageIdx]?.statusKey ?? ''}
                disabled={updateProcessStatus.isPending}
                onChange={(e) => changeProcessStatus(e.target.value)}
                style={{ marginBottom: 10 }}
              >
                {stages.map((stage) => <option key={stage.statusKey} value={stage.statusKey}>{stage.label}</option>)}
              </select>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button className="dp-btn dp-btn--ghost dp-btn--sm" type="button" disabled={updateProcessStatus.isPending || stageIdx <= 0} onClick={() => changeProcessStatus(stages[Math.max(stageIdx - 1, 0)].statusKey)}>Retroceder</button>
                <button className="dp-btn dp-btn--primary dp-btn--sm" type="button" disabled={updateProcessStatus.isPending || stageIdx >= stages.length - 1} onClick={() => changeProcessStatus(stages[Math.min(stageIdx + 1, stages.length - 1)].statusKey)}>Adelantar</button>
              </div>
              {statusError && <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--dp-error)' }}>{statusError}</p>}
            </div>
          )}

          {primaryPaymentPolicy && (
            <div className="dp-card">
              <h3 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>Condiciones de pago</h3>
              <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--dp-text)', fontWeight: 700 }}>
                {getPaymentPolicyLabel(primaryPaymentPolicy)}
              </p>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.5 }}>
                {getPaymentPolicySummary(primaryPaymentPolicy)}
              </p>
              <div style={{ marginTop: 12, borderTop: '1px solid var(--dp-border-low)', paddingTop: 12 }}>
                {paymentEnabled ? (
                  <>
                    <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.45 }}>
                      Pago inicial requerido: <strong style={{ color: 'var(--dp-text)' }}>{quotation.currencyCode} {initialPaymentAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong> ({firstInstallment.percent}%).
                    </p>
                    <button
                      type="button"
                      className="dp-btn dp-btn--orange dp-btn--sm"
                      disabled={registerPayment.isPending}
                      onClick={() => setShowPaymentModal(true)}
                      style={{ width: '100%' }}
                    >
                      {registerPayment.isPending ? 'Procesando pago…' : 'Pagar ahora'}
                    </button>
                  </>
                ) : currentState === 'sent' ? (
                  <>
                    <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.45 }}>
                      La cotización ya tiene precio. Acepta la cotización para habilitar el pago inicial.
                    </p>
                    <button type="button" className="dp-btn dp-btn--orange dp-btn--sm" disabled={accept.isPending} onClick={onAccept} style={{ width: '100%' }}>
                      {accept.isPending ? 'Procesando…' : 'Aceptar y habilitar pago'}
                    </button>
                  </>
                ) : (
                  <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.45 }}>
                    El pago se habilita cuando el agente envía la cotización y el cliente la acepta. Estado actual: <strong style={{ color: 'var(--dp-text)' }}>{STATE_LABELS[currentState] ?? currentState}</strong>.
                  </p>
                )}
                {paymentMessage && <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--dp-success)' }}>{paymentMessage}</p>}
                {paymentError && <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--dp-error)' }}>{paymentError}</p>}
              </div>
            </div>
          )}

          {showPaymentModal && (
            <div className="dp-modal-overlay" role="dialog" aria-modal="true" aria-label="Pasarela de pago simulada" onClick={(e) => { if (e.target === e.currentTarget && !registerPayment.isPending) setShowPaymentModal(false); }}>
              <div style={{ width: '100%', maxWidth: 460, background: '#fff', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.20)', padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
                  <div>
                    <p className="dp-overline" style={{ marginBottom: 4 }}>Pasarela simulada</p>
                    <h2 style={{ margin: 0, color: 'var(--dp-navy)', fontSize: 20 }}>Pagar {quotation.currencyCode} {initialPaymentAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
                    <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--dp-muted)' }}>Tarjeta de prueba precargada. No se cobra dinero real.</p>
                  </div>
                  <button type="button" className="dp-btn dp-btn--ghost dp-btn--sm" disabled={registerPayment.isPending} onClick={() => setShowPaymentModal(false)}>Cerrar</button>
                </div>
                <div style={{ display: 'grid', gap: 12 }}>
                  <label className="dp-label">Nombre en la tarjeta<input className="dp-input" value={cardName} onChange={(e) => setCardName(e.target.value)} /></label>
                  <label className="dp-label">Número de tarjeta<input className="dp-input" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} /></label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <label className="dp-label">Vence<input className="dp-input" value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} /></label>
                    <label className="dp-label">CVC<input className="dp-input" value={cardCvc} onChange={(e) => setCardCvc(e.target.value)} /></label>
                  </div>
                </div>
                {paymentError && <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--dp-error)' }}>{paymentError}</p>}
                <button type="button" className="dp-btn dp-btn--orange" disabled={registerPayment.isPending} onClick={onRegisterPayment} style={{ width: '100%', marginTop: 18 }}>
                  {registerPayment.isPending ? 'Procesando pago…' : 'Confirmar pago simulado'}
                </button>
              </div>
            </div>
          )}

          {/* Notes */}
          {quotation.notes && (
            <div className="dp-card">
              <h3 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>Notas de la solicitud</h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--dp-muted)', lineHeight: 1.6 }}>{quotation.notes}</p>
            </div>
          )}

          {/* Document progress */}
          {docs.length > 0 && (
            <div className="dp-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--dp-navy)' }}>Progreso documental</h3>
              <div className="dp-progress-track" style={{ marginBottom: 8 }}>
                <div
                  className={`dp-progress-fill ${docPct === 100 ? 'dp-progress-fill--success' : 'dp-progress-fill--orange'}`}
                  style={{ width: `${docPct}%` }}
                />
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--dp-muted)' }}>
                {approvedCount} de {docs.length} documentos aprobados ({docPct}%)
              </p>

              {/* Mini doc status breakdown */}
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {([
                  ['approved', 'check_circle', 'var(--dp-success)', 'Aprobados'],
                  ['uploaded', 'pending',      'var(--dp-warning)', 'En revisión'],
                  ['rejected', 'cancel',       'var(--dp-error)',   'Rechazados'],
                ] as [string, string, string, string][]).map(([status, icon, color, label]) => {
                  const count = docs.filter((d) => d.status === status).length;
                  if (count === 0) return null;
                  return (
                    <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 14, color }}>{icon}</span>
                      <span style={{ color: 'var(--dp-text)', fontWeight: 600 }}>{count}</span>
                      <span style={{ color: 'var(--dp-muted)' }}>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Help tip while waiting */}
          {currentState === 'requested' && (
            <div style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border-low)', borderRadius: 10, padding: '14px 16px', fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.55 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: 'middle', marginRight: 4, color: 'var(--dp-orange)' }}>info</span>
              <strong style={{ color: 'var(--dp-text)' }}>¿Qué sigue?</strong>
              <p style={{ margin: '6px 0 0' }}>
                El agente aduanal revisará tu expediente y los documentos adjuntos.
                Recibirás una notificación cuando respondan con precios y condiciones.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
