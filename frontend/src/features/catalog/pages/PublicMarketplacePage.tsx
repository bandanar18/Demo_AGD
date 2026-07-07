import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';

import { useAuthStore } from '@/lib/auth/auth.store';
import { assetUrl } from '@/lib/api/client';
import { authApi } from '@/features/auth/auth.api';
import { loginSchema } from '@/features/auth/auth.schemas';
import { AuthModal } from '@/features/auth/AuthModal';
import { useServices, useCategories } from '../catalog.hooks';
import type { LogisticsService } from '../catalog.api';
import './PublicMarketplacePage.css';
import '../../home/LandingPage.css';

// ─── Static data ──────────────────────────────────────────────────────────────

const topModules = [
  'Agencias aduanales',
  'Transporte terrestre',
  'Almacenes AGD',
  'Pesaje / Romana',
  'Operadores portuarios',
  'Servicios logisticos',
  'Documentos SIDUNEA',
  'Promociones',
  'Ayuda y soporte',
];

// ─── Landing sections data ─────────────────────────────────────────────────────

const ROLES = [
  {
    title: 'Importador / Exportador',
    desc:  'Solicita servicios, realiza consultas y da seguimiento a su carga.',
    img:   'https://lh3.googleusercontent.com/aida-public/AB6AXuCGW_J_EtWwaAbdWsZUgSKnC9DizIORMo011qoKw_Ok13qear1WuHI2Q9vwISxoBGBKf8YNL1MYXeJCEKXeaQui_rL0A33k-n5Wdo-k1ZvtLH_KDynbjscH82xoU6Bs07i691pLnXmqMlimRTZtOIXiqZBhL5D_tRteJFRwHEva_zuX-mOIKOGDDrujVDVNBbFS58FAHsi5Xn6-XbJJ3UWU9CBfEv-tbFWXWX9PIdC-2LhlgffhOYQIp-QqPc3zd-jJ_XyfrnEKiBZg',
  },
  {
    title: 'Agente Aduanal',
    desc:  'Gestiona documentación crítica y asegura el cumplimiento normativo.',
    img:   'https://lh3.googleusercontent.com/aida-public/AB6AXuDGHTd8hbTCeMecHi4NSUIeCibc33BotYK4cj1rstxir5ZajORQR1HfNAsX2Zv-08MjUcagjsiiwcBiTaw43PyRCOetPk07fziqZiSzdM6CVdHKVHhlPjaS6YFfqFUwxZG-xxlp8rghggOJfVhyE-ds50JtENZq-zFl6tmvvtyZDykvP_XG4QNBqE49VV0dJJQVMBXvnQOyW-tbpgFc0RsiK6i9Ub-pHz-n3hQMA4cHlZLdWiLgapDJ7zKCxCyhH7zJavVV66X',
  },
  {
    title: 'Operador Portuario',
    desc:  'Coordinación de buques, atraques, muelle y patios de contenedores.',
    img:   'https://lh3.googleusercontent.com/aida-public/AB6AXuAcYQtdGJCgjkrJ-7CVYGB18z-jHmz6gcB4a9p0SHWD-zVJIcyDbDni0AxCXUwUCBpl8VNRa0EumCo7nx1T63uSb57C1uteL_M3kfvFEq7eM8-qGuIUrz6_368sp_tL0KWS3TUnwRWlAUtIPBq6idxpq9ziMesS4KdkJO7CEZRO8R-GTXzI_KetdulzRdAyY4SjprTm0bZSxGDLmM5qE90i22IetNMYZ-PKYmTZzLdL0mTGpICrVEfqAjfbMAeiWbO7m5hK8MHBUyH5',
  },
  {
    title: 'Almacén AGD',
    desc:  'Operación logística, control de inventario y despacho de mercancías.',
    img:   'https://lh3.googleusercontent.com/aida-public/AB6AXuBx0o7nwcxM63limVk1WMTKvHz3hnXdh5Frs_tEIEXvn2XRQoMDJ4YnYU64dhZyjD-Y6mozoWNUNSIfh3eYEMu3M0F-PRK0MurWz6vYOmr2-FmQKEoKsE8RgF7Irxwv8uCTlqGTQwiQSufTN3IBdxutN7LtympMZUky4df55RbNFiF6Y_ydIIM_6ZRzz4KIUP9N97S_P8jORcgVSXSEZjcpwgQLclUj8GINBTN0_kbSewPP7PWqyc_etiFdNEMXV0L2Vm1uCk85RXX',
  },
  {
    title: 'Transportista',
    desc:  'Gestión de transporte terrestre, citas de retiro y movimientos locales.',
    img:   'https://lh3.googleusercontent.com/aida-public/AB6AXuBNcy-yWdRJihO-NLAiGufe5mI56CSe2D_CXGZiJn6grm8pb-ziNltpKQzcYNDBDo9WlfadFTZSN15uKnU-fcPTcsN0MefEC_d27RfreL8kieFgUSTGCT4W_xXALnjbJItVj9-VO_8wQODpTMd9Xs9blEXb4dZ6vAX7x6a9uMcqhAarJW5bi6prBzwpIA-ClWpapNzwjVp57ejv85RpQdTmBb9enSAhd5SIeiMWScg2xOHplJOPKx6xAqsatN45-CXnRkgn5tTCSWIT',
  },
  {
    title: 'Superadmin',
    desc:  'Configuración del sistema, monitoreo de KPIs y control de gobernanza.',
    img:   'https://lh3.googleusercontent.com/aida-public/AB6AXuDtE00HpjONDTKwneIBTpb_jxhIlAqHk1e2ww5L07YD7sIF2HkwBVOHztSiK89DHHBhpibD4E7O8TnFXe87X-wNPDAbbV9c_H5LERV_XWEN7uNe9fyEK6Nih9zA1SPBuQxJH7335oaIAJj3t6hq8NVOPqB2xF3LmGCpi5p1mgdaFobafhizO2xtSD4IvN3bkZpMRu5jJACi_Mgb7sOT_kxWEQId4-Z_g3cmZnkaH6ZIKq_a5IpFoKr43p8Mq1JxmLNywGVznURkEmyX',
  },
];

const BENEFITS = [
  { icon: 'visibility',              title: 'Visibilidad 360°',         desc: 'Trazabilidad total de la carga desde el registro hasta la salida final del puerto.' },
  { icon: 'fact_check',              title: 'Cumplimiento Garantizado',  desc: 'Validación automática de normativas SIDUNEA y procesos aduanales.' },
  { icon: 'precision_manufacturing', title: 'Automatización',            desc: 'Reducción de errores manuales y tiempos de espera mediante flujos digitales.' },
  { icon: 'api',                     title: 'Integración API',           desc: 'Conectividad abierta con sistemas externos de clientes y transportistas.' },
];

const HERO_BG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuB91m2YMt-X3-QhXmExk_WCfe6K47nf6wgphqDqobkZFbP7Sh81pPsGntrewNPFCjWQJK2l2uerIjKjg-XIqRv6TEuFAOkA4V7u6X-eJhK2g5Gk3pgaDyemCo6TD8LxtqbO7B8cDkE6rVf7o4XtfIxGBzKMKR9szuMIHoQ62ce83CgRy0tb46ZOiFEaJy67LEiJwiCCGz0Di_O5NHTYqn_kLa0hE4RC6AYoXNZUHvczTmWeX36hbDr52F-btF0HCTpld3JQFWIVjJ3m';

// ── Mapa de cobertura ──────────────────────────────────────────────────────────
type MapCity = { x: number; y: number; label: string; up?: boolean };
const VE_CITIES: Record<string, MapCity> = {
  'la-guaira':      { x: 545, y: 132, label: 'La Guaira',      up: true },
  'caracas':        { x: 552, y: 180, label: 'Caracas' },
  'valencia':       { x: 445, y: 188, label: 'Valencia' },
  'puerto-cabello': { x: 415, y: 132, label: 'Puerto Cabello', up: true },
  'maracaibo':      { x: 140, y: 192, label: 'Maracaibo' },
  'barcelona':      { x: 675, y: 150, label: 'Barcelona',      up: true },
  'puerto-ordaz':   { x: 762, y: 332, label: 'Puerto Ordaz' },
};
const CITY_KEYS = Object.keys(VE_CITIES);

const PROVIDER_CITY: Array<[string, string]> = [
  ['agd',        'la-guaira'],
  ['aduana',     'caracas'],
  ['transpetrol','valencia'],
  ['maersk',     'la-guaira'],
  ['plg',        'la-guaira'],
];

function resolveProviderCity(name: string): string {
  const n = name.toLowerCase().trim();
  for (const [needle, city] of PROVIDER_CITY) {
    if (n.includes(needle)) return city;
  }
  let h = 0;
  for (let i = 0; i < n.length; i += 1) h = (h * 31 + n.charCodeAt(i)) >>> 0;
  return CITY_KEYS[h % CITY_KEYS.length];
}

const VE_LAND_PATH =
  'M 96,150 L 150,118 L 250,100 L 360,88 L 480,92 L 600,80 L 700,66 ' +
  'L 800,96 L 880,150 L 905,205 L 870,252 L 815,340 L 745,452 L 600,500 ' +
  'L 430,512 L 300,478 L 205,400 L 142,310 L 92,225 Z';

function categoryIcon(name?: string): string {
  const n = (name ?? '').toLowerCase();
  if (/adua|customs|dua|despacho/.test(n)) return 'gavel';
  if (/transp|carga|flete|terrestre|cami[oó]n/.test(n)) return 'local_shipping';
  if (/almac|wms|inventar|dep[oó]sito|storage|bodega/.test(n)) return 'inventory_2';
  if (/puerto|portuar|naviera|mar[ií]tim|buque|naval/.test(n)) return 'directions_boat';
  if (/pesaje|romana|b[aá]scula|scale/.test(n)) return 'scale';
  if (/document|sidunea|legal|certific/.test(n)) return 'description';
  if (/segur|seguro|insur/.test(n)) return 'verified_user';
  if (/consolid|lcl|fcl/.test(n)) return 'inventory';
  return 'category';
}

function minServiceRate(rates?: Array<{ price: string; currencyCode: string; uom?: { name: string } }>) {
  if (!rates || rates.length === 0) return null;
  let best = rates[0];
  for (const r of rates) { if (Number(r.price) < Number(best.price)) best = r; }
  const price = Number(best.price);
  if (!Number.isFinite(price) || price <= 0) return null;
  return { price, currency: best.currencyCode || 'USD', uom: best.uom?.name };
}

function formatSla(minutes?: number | null): string | null {
  if (minutes == null || minutes <= 0) return null;
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 1440)} d`;
}

// Tier de precio ($ … $$$$) derivado de la tarifa real más baja del servicio.
function priceTierOf(price: number): number {
  if (price < 25) return 1;
  if (price < 100) return 2;
  if (price < 500) return 3;
  return 4;
}

// ─── Yelp-style result row ─────────────────────────────────────────────────────

function ServiceResultRow({ service, index }: { service: LogisticsService; index: number }) {
  const navigate = useNavigate();
  const [imgIdx, setImgIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const images = service.images ?? [];
  const providerName = service.provider?.tradeName || service.provider?.legalName || 'Proveedor verificado';
  const providerType = service.provider?.providerType === 'carrier' ? 'Transportista' : 'Proveedor verificado';
  const category = service.category?.name || 'Logística';
  const rate = minServiceRate(service.rates);
  const tier = rate ? priceTierOf(rate.price) : 0;
  const sla = formatSla(service.slaMinutes);
  const city = VE_CITIES[resolveProviderCity(providerName)]?.label ?? 'Cobertura nacional';
  const showImg = (i: number) => setImgIdx((i + images.length) % images.length);

  return (
    <article className="mp-yelp-row">
      <div className="mp-yelp-photo">
        {images.length > 0 ? (
          <>
            <img src={assetUrl(images[imgIdx])} alt={service.name} loading="lazy"
              onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            {images.length > 1 && (
              <>
                <button type="button" className="mp-yelp-arrow mp-yelp-arrow--l" aria-label="Foto anterior"
                  onClick={() => showImg(imgIdx - 1)}>
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                <button type="button" className="mp-yelp-arrow mp-yelp-arrow--r" aria-label="Foto siguiente"
                  onClick={() => showImg(imgIdx + 1)}>
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
                <div className="mp-yelp-dots">
                  {images.map((_, i) => <span key={i} className={i === imgIdx ? 'is-on' : ''} />)}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="mp-yelp-photo-empty">
            <span className="material-symbols-outlined">{categoryIcon(category)}</span>
          </div>
        )}
      </div>

      <div className="mp-yelp-body">
        <h3 className="mp-yelp-name">
          <span className="mp-yelp-rank">{index + 1}.</span>
          <button type="button" className="mp-yelp-name-link"
            onClick={() => navigate(`/marketplace/services/${service.slug}`)}>
            {providerName}
          </button>
        </h3>
        <div className="mp-yelp-meta">
          <span className="mp-yelp-verified"><span className="material-symbols-outlined">verified</span>{providerType}</span>
          <span className="mp-yelp-sep">·</span>
          {tier > 0 && <><span className="mp-yelp-tier">{'$'.repeat(tier)}</span><span className="mp-yelp-sep">·</span></>}
          <span className="mp-yelp-loc"><span className="material-symbols-outlined">location_on</span>{city}</span>
          {sla && <><span className="mp-yelp-sep">·</span><span className="mp-yelp-sla"><span className="material-symbols-outlined">schedule</span>SLA {sla}</span></>}
        </div>
        <p className="mp-yelp-service">{service.name}</p>
        {service.description && (
          <p className={`mp-yelp-snippet${expanded ? ' is-expanded' : ''}`}>
            {service.description}
            {service.description.length > 90 && (
              <button type="button" className="mp-yelp-more" onClick={() => setExpanded((v) => !v)}>
                {expanded ? 'menos' : 'más'}
              </button>
            )}
          </p>
        )}
        <div className="mp-yelp-pills">
          <span>{category}</span>
          {service.requiresSiduneaReference && <span>SIDUNEA</span>}
          {service.requiresDocuments && <span>Documentos</span>}
        </div>
      </div>

      <div className="mp-yelp-action">
        {rate ? (
          <div className="mp-yelp-price">
            <span className="mp-yelp-price-label">Desde</span>
            <strong>{rate.currency === 'USD' ? '$' : ''}{rate.price.toLocaleString('es-VE')}{rate.currency !== 'USD' ? ` ${rate.currency}` : ''}</strong>
            {rate.uom && <span className="mp-yelp-price-uom">/ {rate.uom}</span>}
          </div>
        ) : (
          <div className="mp-yelp-price mp-yelp-price--quote">Cotización a medida</div>
        )}
        <button type="button" className="mp-yelp-order"
          onClick={() => navigate(`/marketplace/cotizar?service=${service.slug}&provider=${service.providerId}`)}>
          <span className="material-symbols-outlined">request_quote</span>
          Cotizar
        </button>
        <button type="button" className="mp-yelp-profile"
          onClick={() => navigate(`/marketplace/services/${service.slug}`)}>
          Ver perfil
        </button>
      </div>
    </article>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PublicMarketplacePage() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const [searchParams] = useSearchParams();
  const setSession  = useAuthStore((state) => state.setSession);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const user        = useAuthStore((state) => state.user) as any;
  const accessToken = useAuthStore((state) => state.accessToken);

  const [searchTerm,       setSearchTerm]       = useState(() => searchParams.get('q') ?? '');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isSearchActive,   setIsSearchActive]   = useState(() => !!searchParams.get('q'));
  const [sortBy,           setSortBy]           = useState<'recommended' | 'price_asc' | 'price_desc' | 'name'>('recommended');
  const [priceTier,        setPriceTier]        = useState(0);
  const [featSidunea,      setFeatSidunea]      = useState(false);
  const [featDocs,         setFeatDocs]         = useState(false);
  const [featPhotos,       setFeatPhotos]       = useState(false);
  const [authMode,         setAuthMode]         = useState<'login' | 'register' | null>(null);
  const [login,            setLogin]            = useState('');
  const [password,         setPassword]         = useState('');
  const [fieldErrors,      setFieldErrors]      = useState<Record<string, string>>({});
  const [serverError,      setServerError]      = useState<string | null>(null);

  const { data: categories, isLoading: isCatLoading } = useCategories();
  const { data: servicesData, isLoading: isServLoading, isError } = useServices({
    search: searchTerm || undefined,
    categoryId: selectedCategory || undefined,
    publishedOnly: true,
  });

  const services = servicesData?.data ?? [];
  const selectedCategoryName = selectedCategory && categories
    ? categories.find((category) => category.id === selectedCategory)?.name
    : null;
  const pricedServices = services.filter((service) => minServiceRate(service.rates)).length;
  const documentedServices = services.filter((service) => service.requiresDocuments || (service.docInputs?.length ?? 0) > 0).length;
  const serviceSlaValues = services
    .map((service) => service.slaMinutes)
    .filter((sla): sla is number => typeof sla === 'number' && sla > 0);
  const averageSla = serviceSlaValues.length > 0
    ? Math.round(serviceSlaValues.reduce((total, sla) => total + sla, 0) / serviceSlaValues.length)
    : null;

  // Filtro + orden client-side (precio por tarifa real, características reales).
  const displayServices = useMemo(() => {
    let list = services.slice();
    if (priceTier > 0) {
      list = list.filter((s) => {
        const r = minServiceRate(s.rates);
        return r ? priceTierOf(r.price) === priceTier : false;
      });
    }
    if (featSidunea) list = list.filter((s) => s.requiresSiduneaReference);
    if (featDocs) list = list.filter((s) => s.requiresDocuments || (s.docInputs?.length ?? 0) > 0);
    if (featPhotos) list = list.filter((s) => (s.images?.length ?? 0) > 0);
    const nameOf = (s: LogisticsService) => (s.provider?.tradeName || s.provider?.legalName || s.name || '').toLowerCase();
    // Los servicios sin tarifa quedan siempre al final, en ambas direcciones.
    const byPrice = (dir: 'asc' | 'desc') => (a: LogisticsService, b: LogisticsService) => {
      const pa = minServiceRate(a.rates)?.price;
      const pb = minServiceRate(b.rates)?.price;
      if (pa == null && pb == null) return 0;
      if (pa == null) return 1;
      if (pb == null) return -1;
      return dir === 'asc' ? pa - pb : pb - pa;
    };
    if (sortBy === 'price_asc') list = list.slice().sort(byPrice('asc'));
    else if (sortBy === 'price_desc') list = list.slice().sort(byPrice('desc'));
    else if (sortBy === 'name') list = list.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
    return list;
  }, [services, priceTier, featSidunea, featDocs, featPhotos, sortBy]);

  const mapPins = (() => {
    const agg: Record<string, { count: number; providers: Set<string> }> = {};
    services.forEach((s) => {
      const pname = s.provider?.tradeName || s.provider?.legalName || 'Proveedor';
      const city = resolveProviderCity(pname);
      if (!agg[city]) agg[city] = { count: 0, providers: new Set() };
      agg[city].count += 1;
      agg[city].providers.add(pname);
    });
    return Object.entries(agg).map(([city, data]) => ({
      ...VE_CITIES[city], count: data.count, providers: Array.from(data.providers),
    }));
  })();

  const showMap = !isServLoading && !isError && services.length > 0;

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setSession({ accessToken: data.access_token, refreshToken: data.refresh_token, expiresIn: data.expires_in });
      const fromState = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
      const from = fromState ? `${fromState.pathname}${fromState.search ?? ''}` : '/dashboard';
      navigate(from, { replace: true });
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setServerError(err.response?.data?.message ?? 'Error de autenticacion');
    },
  });

  // Scroll to login if redirected with showLogin state
  useEffect(() => {
    const shouldShowLogin = (location.state as { showLogin?: boolean } | null)?.showLogin;
    if (shouldShowLogin) {
      document.getElementById('login')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [location.state]);

  // Scroll-in fade for landing sections
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>('.lp-section');
    const io = new IntersectionObserver(
      (entries) => { entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lp-visible'); io.unobserve(e.target); } }); },
      { threshold: 0.07 },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [isSearchActive]);

  const onLoginSubmit = (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    setFieldErrors({});
    const parsed = loginSchema.safeParse({ login, password });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => { errors[issue.path.join('.')] = issue.message; });
      setFieldErrors(errors);
      return;
    }
    loginMutation.mutate(parsed.data);
  };

  const handleCategoryClick = (catId: string) => { setSelectedCategory(catId); setIsSearchActive(true); };
  const handleSearchSubmit  = (e: FormEvent) => { e.preventDefault(); setIsSearchActive(true); };

  const isLoggedIn   = !!accessToken;
  const userDisplay: string = user ? (user.name || user.email || '') : '';
  const userInitials = userDisplay.slice(0, 2).toUpperCase() || 'U';

  // ── Inline login form (shared between home and search views) ────────────────
  const loginForm = !isLoggedIn && (
    <section id="login" className="mp-login-section">
      <div>
        <span className="mp-login-eyebrow">Acceso operativo</span>
        <h2>Entra desde el mismo home.</h2>
        <p>
          Los clientes exploran el directorio sin fricción. Los proveedores y operadores entran aquí para
          publicar servicios, gestionar cotizaciones y seguir operaciones.
        </p>
      </div>
      <form className="mp-login-form" onSubmit={onLoginSubmit}>
        <label>
          Email
          <input type="email" value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" required />
          {fieldErrors.login && <span className="form-error">{fieldErrors.login}</span>}
        </label>
        <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
        </label>
        {serverError && <div className="inline-error">{serverError}</div>}
        <button className="mp-login-submit" type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? 'Ingresando...' : 'Ingresar al panel'}
        </button>
        <p className="mp-login-footnote">
          ¿No tienes cuenta? <Link to="/register">Registra tu empresa</Link>
        </p>
      </form>
    </section>
  );

  return (
    <div className="mp-lp lp-root">
      {authMode && <AuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}

      {/* ── Sticky header ──────────────────────────────────────────────── */}
      <div className="mp-header-block">
        <div className="mp-topbar">
          <div className="mp-topbar-inner">
            <button className="mp-brand" type="button"
              onClick={() => { setIsSearchActive(false); navigate('/'); }}>
              Marketplace&nbsp;<span className="mp-brand-sub">Logístico AGD</span>
            </button>

            <form className="mp-search-form" onSubmit={handleSearchSubmit} aria-label="Busqueda global">
              <input className="mp-search-input" type="search"
                placeholder="Buscar agencias, transporte, almacenes, servicios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button type="submit" className="mp-search-btn" aria-label="Buscar">⌕</button>
            </form>

            <div className="mp-nav-actions">
              {isLoggedIn ? (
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
                  <button className="mp-nav-link" type="button" onClick={() => setAuthMode('login')}>Ingresar</button>
                  <button className="mp-nav-cta"  type="button" onClick={() => setAuthMode('register')}>Registro</button>
                </>
              )}
            </div>
          </div>
        </div>

        <nav className="mp-catbar" aria-label="Modulos del marketplace">
          <div className="mp-catbar-inner">
            {topModules.map((module) => (
              <button
                key={module}
                type="button"
                className="mp-catbar-btn"
                onClick={() => {
                  setSearchTerm(module);
                  setIsSearchActive(true);
                }}
              >
                {module}
              </button>
            ))}
          </div>
        </nav>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          SEARCH RESULTS VIEW
          ══════════════════════════════════════════════════════════════════ */}
      {isSearchActive && (
        <div className="mp-search-shell">

          {/* ── Sticky sidebar ──────────────────────────────────────────── */}
          <aside className="mp-filter-panel">
            <div className="mp-filter-inner">
              <button type="button" className="mp-back-home"
                onClick={() => { setIsSearchActive(false); setSelectedCategory(''); setSearchTerm(''); }}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_back</span>
                Volver al inicio
              </button>

              <div className="mp-filter-divider" />

              <div className="mp-filter-header">
                <strong>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 6 }}>tune</span>
                  Filtros
                </strong>
                {(selectedCategory || priceTier || featSidunea || featDocs || featPhotos) && (
                  <button type="button" className="mp-filter-clear"
                    onClick={() => { setSelectedCategory(''); setPriceTier(0); setFeatSidunea(false); setFeatDocs(false); setFeatPhotos(false); }}>
                    Limpiar
                  </button>
                )}
              </div>

              <div className="mp-filter-group">
                <p className="mp-filter-label">Precio</p>
                <div className="mp-price-pills">
                  {[1, 2, 3, 4].map((t) => (
                    <button key={t} type="button"
                      className={`mp-price-pill${priceTier === t ? ' is-active' : ''}`}
                      aria-pressed={priceTier === t}
                      onClick={() => setPriceTier(priceTier === t ? 0 : t)}>
                      {'$'.repeat(t)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mp-filter-divider" />

              <div className="mp-filter-group">
                <p className="mp-filter-label">Categoría</p>
                <button type="button"
                  className={`mp-cat-radio${!selectedCategory ? ' is-active' : ''}`}
                  onClick={() => setSelectedCategory('')}>
                  <span className="mp-cat-radio-icon"><span className="material-symbols-outlined">apps</span></span>
                  Todas las categorías
                </button>
                {isCatLoading
                  ? <span style={{ color: 'var(--mp-muted)', fontSize: 13, padding: '8px 4px' }}>Cargando…</span>
                  : categories?.map((cat) => (
                      <button key={cat.id} type="button"
                        className={`mp-cat-radio${selectedCategory === cat.id ? ' is-active' : ''}`}
                        onClick={() => handleCategoryClick(cat.id)}>
                        <span className="mp-cat-radio-icon"><span className="material-symbols-outlined">{categoryIcon(cat.name)}</span></span>
                        {cat.name}
                      </button>
                    ))}
              </div>

              <div className="mp-filter-divider" />

              <div className="mp-filter-group">
                <p className="mp-filter-label">Características</p>
                <label className="mp-feat-check">
                  <input type="checkbox" checked={featSidunea} onChange={(e) => setFeatSidunea(e.target.checked)} />
                  <span>Requiere SIDUNEA</span>
                </label>
                <label className="mp-feat-check">
                  <input type="checkbox" checked={featDocs} onChange={(e) => setFeatDocs(e.target.checked)} />
                  <span>Requiere documentos</span>
                </label>
                <label className="mp-feat-check">
                  <input type="checkbox" checked={featPhotos} onChange={(e) => setFeatPhotos(e.target.checked)} />
                  <span>Con fotos</span>
                </label>
              </div>
            </div>
          </aside>

          {/* ── Main results area ───────────────────────────────────────── */}
          <main className="mp-results-area">
            <section className="mp-results-hero" aria-label="Resumen de busqueda">
              <div>
                <span className="mp-results-kicker">Directorio operativo AGD</span>
                <h1>{searchTerm ? `Servicios para "${searchTerm}"` : 'Servicios logísticos disponibles'}</h1>
                <p>
                  Filtra proveedores publicados, compara requisitos documentales y solicita una cotización sin salir del flujo operativo.
                </p>
              </div>
              <div className="mp-results-insights" aria-label="Indicadores del resultado">
                <span><strong>{servicesData?.total ?? services.length}</strong> publicados</span>
                <span><strong>{pricedServices}</strong> con tarifa</span>
                <span><strong>{averageSla ? formatSla(averageSla) : 'N/D'}</strong> SLA medio</span>
              </div>
            </section>

            {/* Toolbar */}
            <div className="mp-results-toolbar">
              <div className="mp-results-toolbar-left">
                <span className="mp-results-count">
                  {isServLoading
                    ? 'Buscando…'
                    : `${displayServices.length} resultado${displayServices.length !== 1 ? 's' : ''}`}
                  {selectedCategoryName && (
                    <span className="mp-results-cat-badge">{selectedCategoryName}</span>
                  )}
                </span>
              </div>
              <label className="mp-sort">
                <span className="mp-sort-label">Ordenar:</span>
                <select className="mp-sort-select" value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
                  <option value="recommended">Recomendado</option>
                  <option value="price_asc">Precio: menor a mayor</option>
                  <option value="price_desc">Precio: mayor a menor</option>
                  <option value="name">Nombre (A–Z)</option>
                </select>
              </label>
            </div>

            {isError && (
              <div className="state-card error-state">
                <span className="material-symbols-outlined" style={{ fontSize: 36 }}>error_outline</span>
                <strong>No se pudo cargar el catálogo.</strong>
                <span>Verifica que el backend esté activo.</span>
              </div>
            )}
            {isServLoading && (
              <div className="mp-skeleton-list">
                {[1, 2, 3, 4].map((i) => <div key={i} className="result-row-skeleton" />)}
              </div>
            )}

            {!isServLoading && !isError && (
              displayServices.length === 0 ? (
                <div className="state-card empty-state">
                  <span className="material-symbols-outlined" style={{ fontSize: 48 }}>search_off</span>
                  <strong>Sin resultados.</strong>
                  <span>Ajusta los filtros o prueba otra categoría.</span>
                </div>
              ) : (
                <div className="mp-yelp-list">
                  {displayServices.map((service, i) => (
                    <ServiceResultRow key={service.id} service={service} index={i} />
                  ))}
                </div>
              )
            )}

            {!isServLoading && !isError && loginForm && (
              <div style={{ paddingTop: 48, paddingBottom: 48 }}>{loginForm}</div>
            )}
          </main>

          {/* ── Coverage map sidebar ─────────────────────────────────────── */}
          {showMap && (
            <aside className="mp-map-aside" aria-label="Mapa de cobertura">
              <div className="mp-map-head">
                <span className="mp-map-kicker">Mapa operativo</span>
                <strong>Cobertura de servicios</strong>
                <span>{mapPins.length} ubicacion{mapPins.length !== 1 ? 'es' : ''} · {servicesData?.total ?? services.length} servicios activos</span>
              </div>
              <div className="mp-map-summary">
                <span><strong>{documentedServices}</strong> con documentos</span>
                <span><strong>{pricedServices}</strong> con tarifa base</span>
              </div>
              <div className="mp-map-canvas">
                <svg viewBox="0 0 1000 520" role="img" aria-label="Mapa de cobertura de servicios en Venezuela">
                  <path className="mp-map-land" d={VE_LAND_PATH} />
                  {mapPins.map((pin) => (
                    <g key={pin.label} className="mp-map-pin" transform={`translate(${pin.x} ${pin.y})`}>
                      <title>{pin.label}: {pin.count} servicio{pin.count !== 1 ? 's' : ''} · {pin.providers.join(', ')}</title>
                      <circle className="mp-map-pin-halo" r="24" />
                      <circle className="mp-map-pin-dot"  r="15" />
                      <text className="mp-map-pin-count" dominantBaseline="central">{pin.count}</text>
                    </g>
                  ))}
                </svg>
              </div>
              <ul className="mp-map-legend">
                {mapPins.slice().sort((a, b) => b.count - a.count).map((pin) => (
                  <li key={pin.label} className="mp-map-legend-item">
                    <span className="mp-map-legend-dot" aria-hidden="true" />
                    <span className="mp-map-legend-city">{pin.label}</span>
                    <span className="mp-map-legend-count">{pin.count}</span>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          HOME VIEW — Marketing sections (full-width)
          ══════════════════════════════════════════════════════════════════ */}
      {!isSearchActive && (
        <main>

          {/* ── Hero — descubrimiento primero ───────────────────────── */}
          <section className="mp-hero2">
            <div className="mp-hero2-bg" style={{ backgroundImage: `url('${HERO_BG}')` }} />
            <div className="mp-hero2-overlay" />
            <div className="mp-hero2-glow" />
            <div className="mp-hero2-inner">
              <span className="mp-hero2-badge">
                <span className="material-symbols-outlined">verified</span>
                Proveedores verificados · Gobernanza SIDUNEA
              </span>
              <h1 className="mp-hero2-title">
                Encuentra el servicio logístico que tu <em>operación</em> necesita
              </h1>
              <p className="mp-hero2-sub">
                Agencias aduanales, transporte, almacenes y servicios portuarios en un solo lugar.
                Compara, cotiza y opera sin salir de la plataforma.
              </p>

              <div className="mp-hero2-searchwrap">
                <form className="mp-hero2-search" onSubmit={handleSearchSubmit} role="search" aria-label="Buscar servicios">
                  <span className="material-symbols-outlined">search</span>
                  <input
                    type="search"
                    placeholder="¿Qué servicio necesitas? Ej. agencia aduanal, transporte…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    aria-label="Buscar servicios"
                  />
                  <button type="submit" className="mp-hero2-search-btn">
                    <span className="material-symbols-outlined">search</span>
                    Buscar
                  </button>
                </form>
              </div>

              {!isCatLoading && categories && categories.length > 0 && (
                <div className="mp-hero2-chips">
                  {categories.slice(0, 6).map((cat) => (
                    <button key={cat.id} type="button" className="mp-hero2-chip" onClick={() => handleCategoryClick(cat.id)}>
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="mp-hero2-stats">
                <span className="mp-hero2-stat">
                  <span className="material-symbols-outlined">inventory_2</span>
                  <strong>{servicesData?.total ?? services.length}</strong>&nbsp;servicios publicados
                </span>
                <span className="mp-hero2-stat-sep" aria-hidden="true" />
                <span className="mp-hero2-stat">
                  <span className="material-symbols-outlined">category</span>
                  <strong>{categories?.length ?? 0}</strong>&nbsp;categorías
                </span>
                <span className="mp-hero2-stat-sep" aria-hidden="true" />
                <span className="mp-hero2-stat">
                  <span className="material-symbols-outlined">map</span>
                  Cobertura nacional
                </span>
              </div>
            </div>
          </section>

          {/* ── Categorías ──────────────────────────────────────────── */}
          <section className="mp-disc lp-section">
            <div className="mp-disc-container">
              <div className="mp-disc-head">
                <div>
                  <h2>Explora por categoría</h2>
                  <p>Entra directo al tipo de servicio que buscas.</p>
                </div>
                <button type="button" className="mp-disc-link" onClick={() => setIsSearchActive(true)}>
                  Ver todo <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </div>
              <div className="mp-cat-grid">
                {isCatLoading
                  ? [1, 2, 3, 4, 5, 6, 7, 8].map((i) => <div key={i} className="mp-cat-sk" />)
                  : (categories ?? []).slice(0, 8).map((cat) => (
                      <button key={cat.id} type="button" className="mp-cat-tile" onClick={() => handleCategoryClick(cat.id)}>
                        <span className="mp-cat-icon"><span className="material-symbols-outlined">{categoryIcon(cat.name)}</span></span>
                        <span className="mp-cat-tile-body">
                          <span className="mp-cat-name">{cat.name}</span>
                          <span className="mp-cat-count">Ver proveedores</span>
                        </span>
                      </button>
                    ))}
              </div>
            </div>
          </section>

          {/* ── Servicios destacados (reales) ───────────────────────── */}
          <section className="mp-disc mp-disc--low lp-section">
            <div className="mp-disc-container">
              <div className="mp-disc-head">
                <div>
                  <h2>Servicios destacados</h2>
                  <p>Proveedores verificados listos para cotizar tu operación.</p>
                </div>
                <button type="button" className="mp-disc-link" onClick={() => setIsSearchActive(true)}>
                  Ver todos <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </div>
              <div className="mp-feat-grid">
                {isServLoading ? (
                  [1, 2, 3].map((i) => <div key={i} className="mp-feat-sk" />)
                ) : services.length === 0 ? (
                  <div className="mp-disc-empty">
                    <span className="material-symbols-outlined">storefront</span>
                    <strong>Aún no hay servicios publicados</strong>
                    <span>Vuelve pronto: los proveedores se están incorporando.</span>
                  </div>
                ) : (
                  services.slice(0, 6).map((service) => {
                    const providerName = service.provider?.tradeName || service.provider?.legalName || 'Proveedor verificado';
                    const cover = service.images && service.images.length > 0 ? service.images[0] : '';
                    return (
                      <button
                        key={service.id}
                        type="button"
                        className="mp-feat-card"
                        onClick={() => navigate(`/marketplace/services/${service.slug}`)}
                      >
                        {cover ? (
                          <div className="mp-feat-cover">
                            <img src={assetUrl(cover)} alt={service.name} loading="lazy"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                            {service.category?.name && <span className="mp-feat-cat">{service.category.name}</span>}
                          </div>
                        ) : (
                          <div className="mp-feat-cover mp-feat-cover--ph">
                            <span className="material-symbols-outlined">{categoryIcon(service.category?.name)}</span>
                            {service.category?.name && <span className="mp-feat-cat">{service.category.name}</span>}
                          </div>
                        )}
                        <div className="mp-feat-body">
                          <div className="mp-feat-prov">
                            <span className="mp-feat-prov-avatar">{providerName.slice(0, 2).toUpperCase()}</span>
                            <span className="mp-feat-prov-name">{providerName}</span>
                          </div>
                          <h3 className="mp-feat-name">{service.name}</h3>
                        </div>
                        <div className="mp-feat-foot">
                          <span className="mp-feat-meta"><span className="material-symbols-outlined">verified</span>Verificado</span>
                          <span className="mp-feat-cta">Ver servicio <span className="material-symbols-outlined">arrow_forward</span></span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* ── Cómo funciona ───────────────────────────────────────── */}
          <section className="mp-disc lp-section">
            <div className="mp-disc-container">
              <div className="mp-disc-head">
                <div>
                  <h2>Cómo funciona</h2>
                  <p>De la búsqueda a la operación completa, sin salir de la plataforma.</p>
                </div>
              </div>
              <div className="mp-how-grid">
                {[
                  { icon: 'search',        title: 'Busca y compara',           desc: 'Explora servicios de agencias aduanales, transporte y almacenes con precios y reseñas reales.' },
                  { icon: 'request_quote', title: 'Solicita cotización',        desc: 'Envía tu solicitud al proveedor y recibe una cotización formal en minutos.' },
                  { icon: 'inventory',     title: 'Opera y haz seguimiento',    desc: 'Gestiona documentos, citas y estados de tu operación con trazabilidad total.' },
                ].map((s, i) => (
                  <div className="mp-how-step" key={s.title}>
                    <div className="mp-how-top">
                      <span className="mp-how-num">{i + 1}</span>
                      <span className="material-symbols-outlined mp-how-icon">{s.icon}</span>
                    </div>
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Beneficios ──────────────────────────────────────────── */}
          <section className="lp-benefits lp-section">
            <div className="lp-container">
              <h2 className="lp-h2 lp-center" style={{ marginBottom: 40 }}>¿Por qué operar en AGD?</h2>
              <div className="lp-benefits-grid">
                {BENEFITS.map((b) => (
                  <div className="lp-benefit" key={b.title}>
                    <span className="material-symbols-outlined lp-benefit-icon lp-icon-filled">{b.icon}</span>
                    <h5 className="lp-benefit-title">{b.title}</h5>
                    <p className="lp-benefit-desc">{b.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Roles ───────────────────────────────────────────────── */}
          <section className="lp-roles lp-section">
            <div className="lp-container">
              <h2 className="lp-h2 lp-center">¿Para quién es AGD?</h2>
              <div className="lp-roles-grid">
                {ROLES.map((r) => (
                  <button key={r.title} className="lp-role-card" type="button"
                    onClick={() => isLoggedIn ? navigate('/dashboard') : setAuthMode('register')}>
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

          {/* ── Login (solo no autenticados) ───────────────────────── */}
          <div className="lp-container" style={{ paddingBottom: 64 }}>
            {loginForm}
          </div>

        </main>
      )}

      {/* ── Footer ─────────────────────────────────────────────────────── */}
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

      {/* FAB */}
      <button className="lp-fab" type="button" aria-label="Soporte">
        <span className="material-symbols-outlined">help</span>
      </button>
    </div>
  );
}
