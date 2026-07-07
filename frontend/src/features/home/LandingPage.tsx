import { FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/lib/auth/auth.store';
import { AuthModal } from '@/features/auth/AuthModal';
import './LandingPage.css';

// ─── Static data ─────────────────────────────────────────────────────────────

const MODULES = [
  {
    icon: 'shopping_cart',
    title: 'Marketplace AGD',
    items: ['Directorio de servicios', 'Cotizaciones online', 'Facturación centralizada', 'Panel comercial B2B'],
  },
  {
    icon: 'calendar_month',
    title: 'TOS (Terminal)',
    items: ['Citas y slots de carga', 'Gate-In / Gate-Out', 'Patio y posicionamiento', 'Control de acceso QR'],
  },
  {
    icon: 'inventory_2',
    title: 'WMS (Almacén)',
    items: ['Recepción y pesaje', 'Inventario en tiempo real', 'Trazabilidad de bultos', 'Despacho automatizado'],
  },
  {
    icon: 'gavel',
    title: 'SIDUNEA',
    items: ['Gestión de Manifiesto', 'Declaración DUA/ACT', 'Auditoría cruzada', 'Validación documental'],
  },
];

const STEPS = [
  { n: 1,  icon: 'person_add',     label: 'Registro' },
  { n: 2,  icon: 'description',    label: 'Documentos' },
  { n: 3,  icon: 'event_available',label: 'Cita TOS' },
  { n: 4,  icon: 'minor_crash',    label: 'Gate-In' },
  { n: 5,  icon: 'package_2',      label: 'Recepción' },
  { n: 6,  icon: 'inventory',      label: 'Inventario' },
  { n: 7,  icon: 'cloud_sync',     label: 'Mirroring' },
  { n: 8,  icon: 'search_check',   label: 'Auditoría' },
  { n: 9,  icon: 'request_quote',  label: 'Cotización' },
  { n: 10, icon: 'assignment',     label: 'Orden' },
  { n: 11, icon: 'receipt_long',   label: 'Factura' },
  { n: 12, icon: 'payments',       label: 'Pago' },
  { n: 13, icon: 'logout',         label: 'Salida' },
];

const ROLES = [
  {
    title: 'Importador / Exportador',
    desc: 'Solicita servicios, realiza consultas y da seguimiento a su carga.',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCGW_J_EtWwaAbdWsZUgSKnC9DizIORMo011qoKw_Ok13qear1WuHI2Q9vwISxoBGBKf8YNL1MYXeJCEKXeaQui_rL0A33k-n5Wdo-k1ZvtLH_KDynbjscH82xoU6Bs07i691pLnXmqMlimRTZtOIXiqZBhL5D_tRteJFRwHEva_zuX-mOIKOGDDrujVDVNBbFS58FAHsi5Xn6-XbJJ3UWU9CBfEv-tbFWXWX9PIdC-2LhlgffhOYQIp-QqPc3zd-jJ_XyfrnEKiBZg',
  },
  {
    title: 'Agente Aduanal',
    desc: 'Gestiona documentación crítica y asegura el cumplimiento normativo.',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDGHTd8hbTCeMecHi4NSUIeCibc33BotYK4cj1rstxir5ZajORQR1HfNAsX2Zv-08MjUcagjsiiwcBiTaw43PyRCOetPk07fziqZiSzdM6CVdHKVHhlPjaS6YFfqFUwxZG-xxlp8rghggOJfVhyE-ds50JtENZq-zFl6tmvvtyZDykvP_XG4QNBqE49VV0dJJQVMBXvnQOyW-tbpgFc0RsiK6i9Ub-pHz-n3hQMA4cHlZLdWiLgapDJ7zKCxCyhH7zJavVV66X',
  },
  {
    title: 'Operador Portuario',
    desc: 'Coordinación de buques, atraques, muelle y patios de contenedores.',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAcYQtdGJCgjkrJ-7CVYGB18z-jHmz6gcB4a9p0SHWD-zVJIcyDbDni0AxCXUwUCBpl8VNRa0EumCo7nx1T63uSb57C1uteL_M3kfvFEq7eM8-qGuIUrz6_368sp_tL0KWS3TUnwRWlAUtIPBq6idxpq9ziMesS4KdkJO7CEZRO8R-GTXzI_KetdulzRdAyY4SjprTm0bZSxGDLmM5qE90i22IetNMYZ-PKYmTZzLdL0mTGpICrVEfqAjfbMAeiWbO7m5hK8MHBUyH5',
  },
  {
    title: 'Almacén AGD',
    desc: 'Operación logística, control de inventario y despacho de mercancías.',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBx0o7nwcxM63limVk1WMTKvHz3hnXdh5Frs_tEIEXvn2XRQoMDJ4YnYU64dhZyjD-Y6mozoWNUNSIfh3eYEMu3M0F-PRK0MurWz6vYOmr2-FmQKEoKsE8RgF7Irxwv8uCTlqGTQwiQSufTN3IBdxutN7LtympMZUky4df55RbNFiF6Y_ydIIM_6ZRzz4KIUP9N97S_P8jORcgVSXSEZjcpwgQLclUj8GINBTN0_kbSewPP7PWqyc_etiFdNEMXV0L2Vm1uCk85RXX',
  },
  {
    title: 'Transportista',
    desc: 'Gestión de transporte terrestre, citas de retiro y movimientos locales.',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNcy-yWdRJihO-NLAiGufe5mI56CSe2D_CXGZiJn6grm8pb-ziNltpKQzcYNDBDo9WlfadFTZSN15uKnU-fcPTcsN0MefEC_d27RfreL8kieFgUSTGCT4W_xXALnjbJItVj9-VO_8wQODpTMd9Xs9blEXb4dZ6vAX7x6a9uMcqhAarJW5bi6prBzwpIA-ClWpapNzwjVp57ejv85RpQdTmBb9enSAhd5SIeiMWScg2xOHplJOPKx6xAqsatN45-CXnRkgn5tTCSWIT',
  },
  {
    title: 'Superadmin',
    desc: 'Configuración del sistema, monitoreo de KPIs y control de gobernanza.',
    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDtE00HpjONDTKwneIBTpb_jxhIlAqHk1e2ww5L07YD7sIF2HkwBVOHztSiK89DHHBhpibD4E7O8TnFXe87X-wNPDAbbV9c_H5LERV_XWEN7uNe9fyEK6Nih9zA1SPBuQxJH7335oaIAJj3t6hq8NVOPqB2xF3LmGCpi5p1mgdaFobafhizO2xtSD4IvN3bkZpMRu5jJACi_Mgb7sOT_kxWEQId4-Z_g3cmZnkaH6ZIKq_a5IpFoKr43p8Mq1JxmLNywGVznURkEmyX',
  },
];

const ENGINE = [
  { icon: 'schema',               label: 'Workflow Documental' },
  { icon: 'policy',               label: 'Audit Trail' },
  { icon: 'notifications_active', label: 'Notificaciones Real-Time' },
  { icon: 'analytics',            label: 'Reportes Inteligentes' },
  { icon: 'dashboard',            label: 'Dashboards Operativos' },
  { icon: 'lock_person',          label: 'Soft Locks / Bloqueos' },
  { icon: 'traffic',              label: 'Semáforo Operativo' },
  { icon: 'verified_user',        label: 'Seguridad RBAC / ABAC' },
];

const BENEFITS = [
  { icon: 'visibility',              title: 'Visibilidad 360°',          desc: 'Trazabilidad total de la carga desde el registro hasta la salida final del puerto.' },
  { icon: 'fact_check',              title: 'Cumplimiento Garantizado',   desc: 'Validación automática de normativas SIDUNEA y procesos aduanales.' },
  { icon: 'precision_manufacturing', title: 'Automatización',             desc: 'Reducción de errores manuales y tiempos de espera mediante flujos digitales.' },
  { icon: 'api',                     title: 'Integración API',            desc: 'Conectividad abierta con sistemas externos de clientes y transportistas.' },
];

const HERO_BG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuB91m2YMt-X3-QhXmExk_WCfe6K47nf6wgphqDqobkZFbP7Sh81pPsGntrewNPFCjWQJK2l2uerIjKjg-XIqRv6TEuFAOkA4V7u6X-eJhK2g5Gk3pgaDyemCo6TD8LxtqbO7B8cDkE6rVf7o4XtfIxGBzKMKR9szuMIHoQ62ce83CgRy0tb46ZOiFEaJy67LEiJwiCCGz0Di_O5NHTYqn_kLa0hE4RC6AYoXNZUHvczTmWeX36hbDr52F-btF0HCTpld3JQFWIVjJ3m';

// ─── Component ────────────────────────────────────────────────────────────────

export function LandingPage() {
  const navigate    = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const stepsRef    = useRef<HTMLDivElement>(null);
  const [authMode, setAuthMode]     = useState<'login' | 'register' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Scroll-in fade for every .lp-section
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>('.lp-section');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('lp-visible');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.07 },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  const scrollSteps = (dir: 'left' | 'right') =>
    stepsRef.current?.scrollBy({ left: dir === 'right' ? 320 : -320, behavior: 'smooth' });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) navigate(`/marketplace?q=${encodeURIComponent(q)}`);
    else navigate('/marketplace');
  };

  return (
    <div className="lp-root">
      {authMode && (
        <AuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />
      )}

      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <button className="lp-brand" type="button" onClick={() => navigate('/')}>
            AGD LOGÍSTICA
          </button>

          <form className="lp-search-wrap" onSubmit={handleSearch}>
            <span className="material-symbols-outlined lp-search-icon">search</span>
            <input
              className="lp-search"
              type="search"
              placeholder="Buscar servicios, FUR, contenedor, BL…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>

          <div className="lp-nav-links">
            <button className="lp-navlink lp-navlink-active" type="button" onClick={() => navigate('/marketplace')}>
              Servicios
            </button>
            <button className="lp-navlink" type="button">Ecosistema</button>
            <button className="lp-navlink" type="button">Módulos</button>
            <button className="lp-navlink" type="button">Trazabilidad</button>
          </div>

          <div className="lp-nav-actions">
            <button className="lp-icon-btn" type="button" aria-label="Notificaciones">
              <span className="material-symbols-outlined">notifications</span>
            </button>
            <button className="lp-icon-btn" type="button" aria-label="Idioma">
              <span className="material-symbols-outlined">language</span>
            </button>

            {accessToken ? (
              <button className="lp-btn-cta" type="button" onClick={() => navigate('/dashboard')}>
                Dashboard
              </button>
            ) : (
              <>
                <button className="lp-btn-ghost" type="button" onClick={() => setAuthMode('login')}>
                  Ingresar
                </button>
                <button className="lp-btn-cta" type="button" onClick={() => setAuthMode('register')}>
                  Registro
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="lp-main">

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="lp-hero lp-section">
          <div className="lp-hero-bg" style={{ backgroundImage: `url('${HERO_BG}')` }} />
          <div className="lp-hero-overlay" />

          <div className="lp-hero-inner">
            <div>
              <h1 className="lp-h1">
                Marketplace Logístico AGD<br />
                <span className="lp-h1-accent">Gobernanza SIDUNEA</span>
              </h1>
              <p className="lp-hero-sub">
                Ecosistema digital unificado para la gestión integral de operaciones
                portuarias, aduanales y comerciales con trazabilidad total.
              </p>
              <div className="lp-hero-ctas">
                <button
                  className="lp-btn-hero-primary"
                  type="button"
                  onClick={() => navigate('/marketplace')}
                >
                  <span className="material-symbols-outlined">explore</span>
                  Explorar Servicios
                </button>
                <button className="lp-btn-hero-ghost" type="button">
                  <span className="material-symbols-outlined">description</span>
                  Ver Documentación
                </button>
              </div>
            </div>

            {/* KPI cards */}
            <div className="lp-kpi-grid">
              <div className="lp-kpi-card">
                <div className="lp-kpi-top">
                  <span className="lp-kpi-label">CITAS HOY</span>
                  <span className="lp-delta-up">↑ 12%</span>
                </div>
                <div className="lp-kpi-value">1,248</div>
                <div className="lp-sparkline">
                  <div className="lp-sparkline-fill" />
                </div>
              </div>

              <div className="lp-kpi-card">
                <div className="lp-kpi-top">
                  <span className="lp-kpi-label lp-kpi-label--error">ALERTAS CRÍTICAS</span>
                  <span className="lp-badge-error">5 Activas</span>
                </div>
                <div className="lp-kpi-value lp-kpi-value--error">37</div>
                <div className="lp-error-bars">
                  <div className="lp-bar lp-bar--full" />
                  <div className="lp-bar lp-bar--mid" />
                  <div className="lp-bar lp-bar--low" />
                </div>
              </div>

              <div className="lp-kpi-card">
                <div className="lp-kpi-top">
                  <span className="lp-kpi-label">INVENTARIO (PZS)</span>
                  <span className="lp-delta-up">↑ 6%</span>
                </div>
                <div className="lp-kpi-value">23,540</div>
                <p className="lp-kpi-sub">Ocupación: 84%</p>
              </div>

              <div className="lp-kpi-card">
                <div className="lp-kpi-top">
                  <span className="lp-kpi-label">INGRESOS DIARIOS</span>
                  <span className="lp-delta-up">↑ 18%</span>
                </div>
                <div className="lp-kpi-value">$1.26M</div>
                <p className="lp-kpi-sub">Proyección semanal: Meta +5%</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Modules ──────────────────────────────────────────────────── */}
        <section className="lp-modules lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <h2 className="lp-h2">Ecosistema Modular Integrado</h2>
              <div className="lp-divider" />
            </div>
            <div className="lp-modules-grid">
              {MODULES.map((m) => (
                <div className="lp-module-card" key={m.title}>
                  <div className="lp-module-card-head">
                    <div className="lp-module-icon">
                      <span className="material-symbols-outlined lp-icon-filled">{m.icon}</span>
                    </div>
                    <h3 className="lp-module-title">{m.title}</h3>
                  </div>
                  <ul className="lp-module-list">
                    {m.items.map((item) => (
                      <li key={item} className="lp-module-item">
                        <span className="material-symbols-outlined lp-check-icon">check_circle</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Process ──────────────────────────────────────────────────── */}
        <section className="lp-process lp-section">
          <div className="lp-container">
            <div className="lp-process-header">
              <div>
                <span className="lp-overline">Flujo Operativo</span>
                <h2 className="lp-h2">Proceso Integral End-to-End</h2>
              </div>
              <div className="lp-process-arrows">
                <button className="lp-arrow-btn" type="button" aria-label="Anterior" onClick={() => scrollSteps('left')}>
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                <button className="lp-arrow-btn" type="button" aria-label="Siguiente" onClick={() => scrollSteps('right')}>
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            </div>

            <div className="lp-steps-track" ref={stepsRef}>
              {STEPS.map((step, idx) => (
                <div className="lp-step" key={step.n}>
                  <div className="lp-step-circle-wrap">
                    <div className="lp-step-circle">{step.n}</div>
                    {idx < STEPS.length - 1 && <div className="lp-step-line" />}
                  </div>
                  <span className="material-symbols-outlined lp-step-icon">{step.icon}</span>
                  <p className="lp-step-label">{step.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Roles ────────────────────────────────────────────────────── */}
        <section className="lp-roles lp-section">
          <div className="lp-container">
            <h2 className="lp-h2 lp-center">Roles del Ecosistema</h2>
            <div className="lp-roles-grid">
              {ROLES.map((r) => (
                <button
                  key={r.title}
                  className="lp-role-card"
                  type="button"
                  onClick={() => accessToken ? navigate('/dashboard') : setAuthMode('register')}
                >
                  <div className="lp-role-avatar">
                    <div className="lp-role-img" style={{ backgroundImage: `url('${r.img}')` }} />
                  </div>
                  <div>
                    <h4 className="lp-role-title">{r.title}</h4>
                    <p className="lp-role-desc">{r.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── Control Engine ───────────────────────────────────────────── */}
        <section className="lp-engine lp-section">
          <div className="lp-container">
            <div className="lp-engine-head">
              <span className="material-symbols-outlined lp-engine-hub">hub</span>
              <h2 className="lp-h2 lp-h2--light">Motor de Control y Trazabilidad</h2>
            </div>
            <div className="lp-engine-grid">
              {ENGINE.map((f) => (
                <div className="lp-engine-tile" key={f.label}>
                  <span className="material-symbols-outlined lp-engine-icon">{f.icon}</span>
                  <span className="lp-engine-label">{f.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Benefits ─────────────────────────────────────────────────── */}
        <section className="lp-benefits lp-section">
          <div className="lp-container">
            <div className="lp-benefits-grid">
              {BENEFITS.map((b) => (
                <div className="lp-benefit" key={b.title}>
                  <span className="material-symbols-outlined lp-benefit-icon lp-icon-filled">
                    {b.icon}
                  </span>
                  <h5 className="lp-benefit-title">{b.title}</h5>
                  <p className="lp-benefit-desc">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">AGD Logística — Gobernanza SIDUNEA</div>

          <nav className="lp-footer-links" aria-label="Footer">
            {['Privacidad', 'Términos de Servicio', 'Centro de Ayuda', 'API Documentation', 'Estado del Sistema'].map((l) => (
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

      {/* ── FAB ──────────────────────────────────────────────────────────── */}
      <button className="lp-fab" type="button" aria-label="Soporte">
        <span className="material-symbols-outlined">help</span>
      </button>

    </div>
  );
}
