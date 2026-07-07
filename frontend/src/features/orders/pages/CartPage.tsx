import { useState } from 'react';
import { useCart, useRequestQuotation } from '../orders.hooks';
import { useNavigate } from 'react-router-dom';

export function CartPage() {
  const navigate = useNavigate();
  const { data: cart, isLoading } = useCart();
  const requestQuotation = useRequestQuotation();
  const [clientNotes, setClientNotes] = useState('');

  const handleRequest = () => {
    navigate('/marketplace');
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Marketplace AGD</span>
          <h1 className="dp-title">Carrito Logístico</h1>
          <p className="dp-sub">Revisa tus servicios antes de solicitar cotización (RFQ).</p>
          <div className="dp-divider" />
        </div>
      </div>

      {isLoading ? (
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando carrito…</p>
        </div>
      ) : !cart?.lines?.length ? (
        <div className="dp-empty" style={{ minHeight: 300 }}>
          <span className="material-symbols-outlined">shopping_cart</span>
          <h3>Tu carrito está vacío</h3>
          <p>Ve al marketplace para agregar servicios logísticos.</p>
          <button className="dp-btn dp-btn--orange" onClick={() => navigate('/marketplace')} type="button">
            Ir al Marketplace
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>
          {/* Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {(cart.lines as any[]).map((line: any) => (
              <div key={line.id} className="dp-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                <div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: 'var(--dp-navy)' }}>
                    Servicio #{line.serviceId}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--dp-muted)' }}>
                    Proveedor: {line.providerId}
                  </p>
                </div>
                <span className="dp-badge dp-badge--navy" style={{ flexShrink: 0 }}>
                  Cant: {line.quantity}
                </span>
              </div>
            ))}
          </div>

          {/* Summary sidebar */}
          <div style={{ position: 'sticky', top: 32 }}>
            <div className="dp-card">
              <div className="dp-card-header">
                <h3 className="dp-card-title">
                  <span className="material-symbols-outlined">receipt_long</span>
                  Resumen
                </h3>
              </div>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--dp-muted)' }}>
                Total de servicios: <strong>{cart.lines.length}</strong>
              </p>

              <div className="dp-form-group">
                <label className="dp-label">Notas para los proveedores</label>
                <textarea
                  className="dp-input"
                  style={{ minHeight: 80, paddingTop: 10, resize: 'vertical' }}
                  value={clientNotes}
                  onChange={(e) => setClientNotes(e.target.value)}
                  placeholder="Instrucciones especiales…"
                />
              </div>

              <button
                className="dp-btn dp-btn--orange"
                style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
                onClick={handleRequest}
                disabled={requestQuotation.isPending}
                type="button"
              >
                {requestQuotation.isPending ? 'Procesando…' : 'Solicitar Cotización (RFQ)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
