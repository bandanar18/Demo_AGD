import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useAuthStore } from '@/lib/auth/auth.store';
import { useServiceBySlug } from '../catalog.hooks';
import { assetUrl } from '@/lib/api/client';
import { AuthModal } from '@/features/auth/AuthModal';
import { RequestQuotationModal } from '@/features/orders/components/RequestQuotationModal';
import { getPaymentPolicyLabel, getPaymentPolicySummary, type PaymentPolicy } from '../payment-policy';
import './ServiceDetailPage.css';
import './PublicMarketplacePage.css';
import '../../home/LandingPage.css';

// ── Static top modules ────────────────────────────────────────────
const topModules = [
  'Agencias aduanales',
  'Transporte terrestre',
  'Almacenes AGD',
  'Operadores portuarios',
  'Servicios logisticos',
  'Documentos SIDUNEA',
  'Promociones',
  'Ayuda y soporte',
];

// ── Auth-gate modal overlay ───────────────────────────────────────
interface AuthGateProps {
  serviceName: string;
  onLogin:    () => void;
  onRegister: () => void;
  onClose:    () => void;
}

function AuthGateModal({ serviceName, onLogin, onRegister, onClose }: AuthGateProps) {
  return createPortal(
    <div
      className="sd-gate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Acceso requerido"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="sd-gate-card">
        <button className="sd-gate-close" type="button" onClick={onClose} aria-label="Cerrar">
          <span className="material-symbols-outlined">close</span>
        </button>

        {/* Icon */}
        <div className="sd-gate-icon">
          <span className="material-symbols-outlined">lock</span>
        </div>

        {/* Copy */}
        <h2 className="sd-gate-title">Necesitas una cuenta para cotizar</h2>
        <p className="sd-gate-desc">
          Para solicitar una cotización de{' '}
          <strong>"{serviceName}"</strong> y acceder a tarifas, SLAs y condiciones
          operativas necesitas iniciar sesión o crear tu cuenta gratuita.
        </p>

        {/* Benefits */}
        <ul className="sd-gate-benefits">
          {[
            { icon: 'request_quote', text: 'Solicita cotizaciones en tiempo real' },
            { icon: 'track_changes',  text: 'Seguimiento de operaciones y carga' },
            { icon: 'gavel',          text: 'Acceso a documentos SIDUNEA' },
            { icon: 'verified_user',  text: 'Proveedores verificados y certificados' },
          ].map(({ icon, text }) => (
            <li key={text}>
              <span className="material-symbols-outlined">{icon}</span>
              {text}
            </li>
          ))}
        </ul>

        {/* CTAs */}
        <div className="sd-gate-actions">
          <button className="sd-gate-btn-primary" type="button" onClick={onRegister}>
            <span className="material-symbols-outlined">person_add</span>
            Crear cuenta gratis
          </button>
          <button className="sd-gate-btn-secondary" type="button" onClick={onLogin}>
            Ya tengo cuenta — Ingresar
          </button>
        </div>

        <p className="sd-gate-note">
          Al registrarte aceptas los <a href="#">Términos de Servicio</a> y la{' '}
          <a href="#">Política de Privacidad</a> de AGD Logística.
        </p>
      </div>
    </div>,
    document.body,
  );
}

// ── Main component ────────────────────────────────────────────────
export function ServiceDetailPage() {
  const { slug }    = useParams<{ slug: string }>();
  const navigate    = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const user        = useAuthStore((s) => s.user) as any;
  const userDisplay: string = user ? (user.name || user.email || '') : '';
  const userInitials = userDisplay.slice(0, 2).toUpperCase() || 'U';

  const [activeImg,   setActiveImg]   = useState(0);
  const [volume,      setVolume]      = useState(10);
  const [weight,      setWeight]      = useState(500);
  const [days,        setDays]        = useState(30);
  // Auth gate state
  const [showGate,       setShowGate]       = useState(false);
  const [authMode,       setAuthMode]       = useState<'login' | 'register' | null>(null);
  const [pendingCotizar, setPendingCotizar] = useState(false);
  // RFQ modal
  const [showRfqModal,   setShowRfqModal]   = useState(false);

  const { data: service, isLoading, error } = useServiceBySlug(slug || '');

  // ── Derived ──────────────────────────────────────────────────────
  const providerName = service?.provider?.tradeName || service?.provider?.legalName || 'Proveedor verificado';
  const paymentPolicy = service?.serviceScope?.paymentPolicy as PaymentPolicy | undefined;
  const scopeEntries = service?.serviceScope && Object.keys(service.serviceScope).length
    ? Object.entries(service.serviceScope).filter(([key]) => key !== 'paymentPolicy')
    : [];
  const slaDisplay = service?.slaMinutes ? `${service.slaMinutes} min` : 'Pendiente';
  const terms: [string, string][] = service
    ? [
        ['SLA',        slaDisplay],
        ['SIDUNEA',    service.requiresSiduneaReference ? 'Requerido' : 'No requerido'],
        ['Documentos', service.requiresDocuments        ? 'Requerido' : 'Opcional'],
        ['Pago',       getPaymentPolicyLabel(paymentPolicy)],
        ...scopeEntries.map(([k, v]): [string, string] => [
          k.replace(/_/g, ' '),
          typeof v === 'string' ? v : JSON.stringify(v),
        ]),
      ]
    : [];

  // ── Calculator ───────────────────────────────────────────────────
  const calcPrice = ((volume * 12) + (weight * 0.05) + (days * 5)).toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

  // ── Auth gate / RFQ modal handler ───────────────────────────────
  const handleCotizar = () => {
    if (accessToken) {
      setShowRfqModal(true);
    } else {
      setPendingCotizar(true);
      setShowGate(true);
    }
  };

  const handleGateLogin = () => {
    setShowGate(false);
    setAuthMode('login');
  };
  const handleGateRegister = () => {
    setShowGate(false);
    setAuthMode('register');
  };
  const handleAuthSuccess = () => {
    setAuthMode(null);
    if (pendingCotizar) {
      setPendingCotizar(false);
      setShowRfqModal(true);
    }
  };

  // ── Header shared JSX ───────────────────────────────────────────
  const PageHeader = (
    <div className="mp-header-block">
      <div className="mp-topbar">
        <div className="mp-topbar-inner">
          <button className="mp-brand" type="button" onClick={() => navigate('/marketplace')}>
            Marketplace&nbsp;<span className="mp-brand-sub">Logístico AGD</span>
          </button>

          <form className="mp-search-form" onSubmit={(e) => { e.preventDefault(); navigate('/marketplace'); }}
            aria-label="Busqueda global">
            <input className="mp-search-input" type="search"
              placeholder="Buscar agencias, transporte, almacenes, servicios..." />
            <button type="submit" className="mp-search-btn" aria-label="Buscar">⌕</button>
          </form>

          <div className="mp-nav-actions">
            {accessToken ? (
              <>
                <div className="mp-user-pill">
                  <span className="mp-avatar">{userInitials}</span>
                  <span className="mp-username">{userDisplay}</span>
                </div>
                <button className="mp-nav-cta mp-nav-cta--red" type="button" onClick={() => navigate('/dashboard')}>
                  Dashboard →
                </button>
              </>
            ) : (
              <>
                <button className="mp-nav-link" type="button" onClick={() => { setAuthMode('login'); }}>Ingresar</button>
                <button className="mp-nav-cta"  type="button" onClick={() => { setAuthMode('register'); }}>Registro</button>
              </>
            )}
          </div>
        </div>
      </div>

      <nav className="mp-catbar" aria-label="Módulos del marketplace">
        <div className="mp-catbar-inner">
          {topModules.map((module) => (
            <button key={module} type="button" className="mp-catbar-btn"
              onClick={() => navigate('/marketplace')}>
              {module}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );

  // ─── Loading ─────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="mp-lp sd-page">
        {PageHeader}
        <div className="sd-loading">
          <div className="sd-loading-spinner" />
          <span>Cargando servicio...</span>
        </div>
      </div>
    );
  }

  // ─── Error ───────────────────────────────────────────────────────
  if (error || !service) {
    return (
      <div className="mp-lp sd-page">
        {PageHeader}
        <div className="sd-error">
          <span className="material-symbols-outlined" style={{ fontSize: 56, color: '#c5c5d3' }}>search_off</span>
          <h2>Servicio no encontrado</h2>
          <p>El servicio que buscas no existe o ha sido retirado del catálogo.</p>
          <button className="sd-btn-secondary" style={{ width: 220, marginTop: 8 }}
            type="button" onClick={() => navigate('/marketplace')}>
            Volver al directorio
          </button>
        </div>
      </div>
    );
  }

  const coverImg = service.images && service.images.length > 0
    ? service.images[activeImg] ?? service.images[0]
    : null;

  // Real spec cards — dynamic based on real service data
  const dynamicSpecs = [
    service.slaMinutes ? {
      icon: 'schedule',
      title: 'Tiempo de Respuesta (SLA)',
      desc: `${service.slaMinutes} minutos máximo garantizado.`,
    } : null,
    {
      icon: 'security',
      title: 'Protocolos de Seguridad',
      desc: 'CCTV 24/7, control de acceso y brigada contra incendios NFPA.',
    },
    service.requiresSiduneaReference ? {
      icon: 'gavel',
      title: 'SIDUNEA Integrado',
      desc: 'Requiere referencia SIDUNEA. Sincronización automática con aduana.',
    } : null,
    service.requiresDocuments ? {
      icon: 'description',
      title: 'Documentos Requeridos',
      desc: 'Este servicio requiere documentación completa antes de operar.',
    } : null,
    {
      icon: 'verified',
      title: 'Certificaciones',
      desc: 'ISO 9001:2015, BASC V6 y Operador Económico Autorizado (OEA).',
    },
    {
      icon: 'cloud_sync',
      title: 'Integración WMS',
      desc: 'Conectividad nativa con trazabilidad total de inventario en tiempo real.',
    },
    ...scopeEntries.slice(0, 4).map(([k, v]) => ({
      icon: 'info',
      title: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      desc: typeof v === 'string' ? v : JSON.stringify(v),
    })),
  ].filter(Boolean) as { icon: string; title: string; desc: string }[];

  return (
    <div className="mp-lp sd-page">

      {/* Auth modals */}
      {showGate && (
        <AuthGateModal
          serviceName={service.name}
          onLogin={handleGateLogin}
          onRegister={handleGateRegister}
          onClose={() => setShowGate(false)}
        />
      )}
      {authMode && (
        <AuthModal
          initialMode={authMode}
          onClose={() => setAuthMode(null)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {/* ── Sticky header ─────────────────────────────────────────── */}
      {PageHeader}

      {/* ── Page body ─────────────────────────────────────────────── */}
      <div className="sd-body">

        {/* Breadcrumbs */}
        <nav className="sd-breadcrumb" aria-label="Breadcrumb">
          <button onClick={() => navigate('/marketplace')}>Marketplace</button>
          <span className="sep">/</span>
          <button onClick={() => navigate('/marketplace')}>
            {service.category?.name || 'Servicios'}
          </button>
          <span className="sep">/</span>
          <span className="current">{service.name}</span>
        </nav>

        {/* ── Hero bento grid ───────────────────────────────────────── */}
        <div className="sd-hero-grid">

          {/* Left: image + thumbs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="sd-hero-img-wrap">
              {coverImg ? (
                <img
                  className="sd-hero-img"
                  src={assetUrl(coverImg)}
                  alt={service.name}
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="sd-hero-placeholder">
                  <span className="material-symbols-outlined">warehouse</span>
                </div>
              )}

              <div className="sd-hero-overlay">
                <div className="sd-hero-badges">
                  {service.requiresSiduneaReference && (
                    <span className="sd-badge sd-badge--navy">
                      <span className="material-symbols-outlined" style={{ fontSize: 10, marginRight: 4 }}>verified</span>
                      SIDUNEA Verified
                    </span>
                  )}
                  <span className="sd-badge sd-badge--orange">WMS Integrado</span>
                  <span className="sd-badge sd-badge--green">Auditoría Aprobada</span>
                  {service.category?.name && (
                    <span className="sd-badge sd-badge--blue">{service.category.name}</span>
                  )}
                </div>
                <h1 className="sd-hero-title">{service.name}</h1>
                <p className="sd-hero-location">
                  <span className="material-symbols-outlined">location_on</span>
                  {providerName} · Zona Portuaria AGD
                </p>
              </div>
            </div>

            {/* Thumbnail strip */}
            {service.images && service.images.length > 1 && (
              <div className="sd-thumbs">
                {service.images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    className={`sd-thumb${i === activeImg ? ' active' : ''}`}
                    onClick={() => setActiveImg(i)}
                    aria-label={`Foto ${i + 1}`}
                  >
                    <img src={assetUrl(img)} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: provider trust panel */}
          <div className="sd-trust-panel">
            <div className="sd-provider-card">
              <div className="sd-provider-top">
                <div className="sd-provider-icon-text">{providerName.slice(0, 2).toUpperCase()}</div>
                <div>
                  <span className="sd-provider-eyebrow">Proveedor</span>
                  <h2 className="sd-provider-name">{providerName}</h2>
                  <div className="sd-stars-row">
                    <span className="sd-stars">★★★★</span>
                    <span className="sd-stars" style={{ color: '#d1d5db', fontSize: 14 }}>★</span>
                    <span className="sd-stars-val">4.8</span>
                    <span className="sd-stars-reviews">(124 opiniones)</span>
                  </div>
                </div>
              </div>

              <div className="sd-divider" />

              {/* Availability */}
              <div className="sd-avail">
                <div className="sd-avail-row">
                  <span className="sd-avail-label">Disponibilidad Inmediata</span>
                  <span className="sd-avail-val">84%</span>
                </div>
                <div className="sd-avail-bar">
                  <div className="sd-avail-fill" style={{ width: '84%' }} />
                </div>
              </div>

              {/* CTAs — auth-gated */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  className="sd-btn-primary"
                  type="button"
                  onClick={() => handleCotizar()}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>request_quote</span>
                  Solicitar Cotización (RFQ)
                </button>
                <button
                  className="sd-btn-secondary"
                  type="button"
                  onClick={() => handleCotizar()}
                >
                  Consultar Disponibilidad
                </button>
              </div>

              {/* Auth hint for guests */}
              {!accessToken && (
                <p className="sd-auth-hint">
                  <span className="material-symbols-outlined">info</span>
                  Necesitas <button type="button" onClick={() => setAuthMode('login')}>iniciar sesión</button> o{' '}
                  <button type="button" onClick={() => setAuthMode('register')}>registrarte</button> para cotizar.
                </p>
              )}
            </div>

            {/* Quick stats — pulled from real service data */}
            <div className="sd-quick-stats">
              <div className="sd-stat-card">
                <span className="sd-stat-label">SLA Respuesta</span>
                <span className="sd-stat-value">{slaDisplay}</span>
              </div>
              <div className="sd-stat-card">
                <span className="sd-stat-label">Estado Aduana</span>
                <span className="sd-stat-value sd-stat-value--green">Cleared</span>
              </div>
              <div className="sd-stat-card">
                <span className="sd-stat-label">Publicado</span>
                <span className="sd-stat-value">{new Date(service.createdAt).getFullYear()}</span>
              </div>
              <div className="sd-stat-card">
                <span className="sd-stat-label">Documentos</span>
                <span className="sd-stat-value">{service.requiresDocuments ? 'Requeridos' : 'Opcional'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Details two-column layout ──────────────────────────────── */}
        <div className="sd-detail-grid">

          {/* Left column */}
          <div className="sd-main-col">

            {/* Description — real data */}
            {service.description && (
              <section>
                <h3 className="sd-section-title">Propuesta de Valor</h3>
                <p className="sd-description">{service.description}</p>
              </section>
            )}

            {/* Technical specs — dynamic cards */}
            <section>
              <h3 className="sd-section-title--plain">Especificaciones Técnicas</h3>
              <div className="sd-specs-grid">
                {dynamicSpecs.map((spec) => (
                  <div key={spec.title} className="sd-spec-card">
                    <div className="sd-spec-icon">
                      <span className="material-symbols-outlined">{spec.icon}</span>
                    </div>
                    <div>
                      <h4>{spec.title}</h4>
                      <p>{spec.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Requirements — real data */}
            {service.requirements && service.requirements.length > 0 && (
              <section>
                <h3 className="sd-section-title--plain">Requisitos del Servicio</h3>
                <div className="sd-req-chips">
                  {service.requirements.map((req) => (
                    <span
                      key={req.id}
                      className={`sd-req-chip ${req.mandatory ? 'sd-req-chip--required' : 'sd-req-chip--optional'}`}
                      title={req.description ?? undefined}
                    >
                      <span className="material-symbols-outlined">
                        {req.mandatory ? 'check_circle' : 'pending'}
                      </span>
                      {req.name}
                      {req.mandatory && <span className="sd-req-mandatory">*</span>}
                    </span>
                  ))}
                </div>
                <p className="sd-req-note">* Documentos marcados como obligatorios deben adjuntarse al solicitar la cotización.</p>
              </section>
            )}

            {/* Terms — real data */}
            {terms.length > 0 && (
              <section>
                <h3 className="sd-section-title--plain">Términos del Servicio</h3>
                <div className="sd-terms-grid">
                  {terms.map(([key, value]) => (
                    <div key={key} className="sd-term-card">
                      <span className="sd-term-key">{key}</span>
                      <span className="sd-term-val">{value}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Doc Inputs — real data from service */}
            {service.docInputs && service.docInputs.length > 0 && (
              <section>
                <h3 className="sd-section-title--plain">Documentos requeridos</h3>
                <div className="sd-doc-inputs">
                  {[...service.docInputs]
                    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                    .map((d) => (
                      <div key={d.id} className="sd-doc-input-row">
                        <span className={`doc-badge-req ${d.required ? 'doc-badge-req--yes' : 'doc-badge-req--opt'}`}>
                          {d.required ? 'Req.' : 'Opc.'}
                        </span>
                        <span className="sd-doc-input-label">{d.label}</span>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {service.requiresSiduneaReference && (
              <section>
                <div className="sd-sidunea-note">
                  <span className="material-symbols-outlined">policy</span>
                  Este servicio requiere referencia activa en SIDUNEA World.
                </div>
              </section>
            )}

            {/* Rates — real data */}
            {service.rates && service.rates.length > 0 && (
              <section>
                <h3 className="sd-section-title--plain">Tarifas Publicadas</h3>
                <div className="sd-rates-grid">
                  {service.rates.map((rate) => (
                    <div key={rate.id} className="sd-rate-card">
                      <span className="sd-rate-uom">
                        {rate.uom ? `por ${rate.uom.name}` : 'tarifa base'}
                      </span>
                      <span className="sd-rate-price">
                        {parseFloat(rate.price).toLocaleString('en-US', { minimumFractionDigits: 0 })}
                      </span>
                      <span className="sd-rate-currency">{rate.currencyCode}</span>
                      {parseFloat(rate.minQuantity) > 0 && (
                        <span className="sd-rate-min">Mín. {rate.minQuantity}</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="sd-section-title--plain">Condiciones de Pago</h3>
              <div className="sd-term-card" style={{ padding: 18 }}>
                <span className="sd-term-key">{getPaymentPolicyLabel(paymentPolicy)}</span>
                <span className="sd-term-val" style={{ marginTop: 6 }}>{getPaymentPolicySummary(paymentPolicy)}</span>
              </div>
            </section>

            {/* CTA repeat for bottom of page */}
            <div className="sd-bottom-cta">
              <div className="sd-bottom-cta-text">
                <h4>¿Listo para solicitar este servicio?</h4>
                <p>Obtén una cotización personalizada en minutos.</p>
              </div>
              <button
                className="sd-btn-primary"
                type="button"
                style={{ width: 'auto', padding: '13px 32px' }}
                onClick={() => handleCotizar()}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>request_quote</span>
                Solicitar Cotización
              </button>
            </div>
          </div>

          {/* Right column — sticky */}
          <div className="sd-right-col">

            {/* Rate calculator */}
            <section className="sd-calc">
              <div className="sd-calc-head">
                <span className="material-symbols-outlined">calculate</span>
                <h3>Calculadora de Tarifas</h3>
              </div>
              <div className="sd-calc-fields">
                <div>
                  <label className="sd-calc-label" htmlFor="sd-volume">Volumen Estimado</label>
                  <div className="sd-calc-input-wrap">
                    <input id="sd-volume" className="sd-calc-input" type="number" min="0"
                      value={volume} onChange={(e) => setVolume(Math.max(0, Number(e.target.value)))} />
                    <span className="sd-calc-unit">m³</span>
                  </div>
                </div>
                <div>
                  <label className="sd-calc-label" htmlFor="sd-weight">Peso Total</label>
                  <div className="sd-calc-input-wrap">
                    <input id="sd-weight" className="sd-calc-input" type="number" min="0"
                      value={weight} onChange={(e) => setWeight(Math.max(0, Number(e.target.value)))} />
                    <span className="sd-calc-unit">kg</span>
                  </div>
                </div>
                <div>
                  <label className="sd-calc-label" htmlFor="sd-days">Duración</label>
                  <div className="sd-calc-input-wrap">
                    <input id="sd-days" className="sd-calc-input" type="number" min="1"
                      value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value)))} />
                    <span className="sd-calc-unit">Días</span>
                  </div>
                </div>
              </div>

              {/* Show real rate reference if available */}
              {service.rates && service.rates.length > 0 && (
                <div className="sd-calc-real-rates">
                  <p className="sd-calc-rates-label">Tarifas reales del proveedor:</p>
                  {service.rates.slice(0, 3).map((r) => (
                    <div key={r.id} className="sd-calc-rate-row">
                      <span>{r.uom ? `Por ${r.uom.name}` : 'Base'}</span>
                      <strong>{r.currencyCode} {parseFloat(r.price).toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
              )}

              <div className="sd-calc-result">
                <span className="sd-calc-result-label">Tarifa Estimada</span>
                <div className="sd-calc-result-row">
                  <span className="sd-calc-price">${calcPrice}</span>
                  <span className="sd-calc-currency">USD</span>
                </div>
                <p className="sd-calc-note">*Estimación referencial. Sujeto a validación técnica y disponibilidad.</p>
              </div>

              <button
                className="sd-btn-primary"
                type="button"
                style={{ marginTop: 16 }}
                onClick={() => handleCotizar()}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                {accessToken ? 'Enviar Solicitud de Cotización' : 'Cotizar — Requiere cuenta'}
              </button>
            </section>

            {/* Reviews */}
            <section>
              <p className="sd-reviews-head">Reseñas de Clientes</p>
              <div className="sd-review-card">
                <div className="sd-review-top">
                  <div className="sd-reviewer-avatar">
                    <img
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuBghn3eqOhcXaz6Dq-ADmHgovSfDHM7R-3lpLJOb-xCnHUEO1MYaRJl2zxQK-HGFxqkbbh26UPAT4qUEgdHj7tw9LDAZrcr6QzNCMhsWy-LTEeyAsjlHQJhAF3JAILFjLpvxr_4m3dTmHJYFQdg7KA_wxWSMKxCxftZczhZL4Mu4rvnSdXCI6BZAB0dGJbT3WvR6xuY9Z29cdu0x4zzZWlT5_4h2hUrq07IK6NWqrY8DVzv0AibDd-3FX4VO610Z0m2LrAgDWODaYqt"
                      alt="Elena Rodriguez"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  </div>
                  <div>
                    <p className="sd-reviewer-name">Elena Rodriguez</p>
                    <p className="sd-reviewer-role">Directora de Operaciones, LogiTrans</p>
                  </div>
                </div>
                <p className="sd-review-text">
                  "La integración con el WMS ha transformado nuestra cadena de suministro.
                  La transparencia en los niveles de inventario y la agilidad en el despacho
                  son excepcionales."
                </p>
              </div>
            </section>

          </div>
        </div>
      </div>

      {/* ── RFQ Modal ──────────────────────────────────────────────── */}
      {showRfqModal && service && createPortal(
        <RequestQuotationModal
          serviceSlug={service.slug}
          providerId={String(service.providerId)}
          onClose={() => setShowRfqModal(false)}
        />,
        document.body,
      )}

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">AGD Logística — Gobernanza SIDUNEA</div>
          <nav className="lp-footer-links" aria-label="Footer">
            {['Privacidad', 'Términos de Servicio', 'Centro de Ayuda', 'Directorio', 'Estado del Sistema'].map((l) => (
              <a key={l} href="#" className="lp-footer-link">{l}</a>
            ))}
          </nav>
          <div className="lp-footer-socials">
            {(['share', 'mail', 'support_agent'] as const).map((icon) => (
              <button key={icon} className="lp-social-btn" type="button" aria-label={icon}>
                <span className="material-symbols-outlined">{icon}</span>
              </button>
            ))}
          </div>
          <p className="lp-footer-copy">
            © 2024 AGD Logística - Sistema de Gobernanza SIDUNEA. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
