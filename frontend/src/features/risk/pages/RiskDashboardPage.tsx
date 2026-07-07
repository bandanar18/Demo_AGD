import { useState } from 'react';
import { useAlerts, useResolveAlert, useEvaluateOperation } from '../risk.hooks';
import { useNavigate } from 'react-router-dom';
import { RiskAlert, EvaluationResult } from '../risk.api';

const SEV_CLASS: Record<string, { badge: string; dot: string; border: string }> = {
  info:     { badge: 'dp-severity--info',     dot: '#0284c7', border: '#7dd3fc' },
  warning:  { badge: 'dp-severity--warning',  dot: '#d97706', border: '#fcd34d' },
  high:     { badge: 'dp-severity--high',     dot: '#9d4300', border: 'rgba(157,67,0,0.4)' },
  critical: { badge: 'dp-severity--critical', dot: '#9d4300', border: 'rgba(157,67,0,0.55)' },
};

function AlertCard({ alert, onResolve }: { alert: RiskAlert; onResolve: (id: string) => void }) {
  const navigate = useNavigate();
  const sev      = SEV_CLASS[alert.severity] ?? SEV_CLASS.warning;

  return (
    <div className="dp-card" style={{ borderLeft: `4px solid ${sev.border}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span className={`dp-severity ${sev.badge}`}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: sev.dot, display: 'inline-block' }} />
          {alert.severity.toUpperCase()} — {alert.ruleCode}
        </span>
        <button
          className="dp-btn dp-btn--link dp-btn--sm"
          onClick={() => navigate(`/dashboard/operations/cases/${alert.operationId}`)}
          type="button"
        >
          Ver Expediente ↗
        </button>
      </div>

      <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--dp-navy)', margin: '0 0 6px' }}>{alert.ruleName}</h3>
      <p style={{ fontSize: 13, color: 'var(--dp-muted)', margin: '0 0 14px', lineHeight: 1.5 }}>{alert.description}</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
        <div style={{ background: 'var(--dp-surface-low)', borderRadius: 8, padding: '10px 14px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--dp-muted)', marginBottom: 4 }}>
            Detectado
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--dp-error)' }}>{alert.detectedValue}</div>
        </div>
        <div style={{ background: 'var(--dp-surface-low)', borderRadius: 8, padding: '10px 14px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--dp-muted)', marginBottom: 4 }}>
            Esperado
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--dp-success)' }}>{alert.expectedValue}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, color: 'var(--dp-muted)' }}>
          Op. #{alert.operationId} · {new Date(alert.createdAt).toLocaleString('es-VE')}
        </span>
        <button
          className="dp-btn dp-btn--danger-ghost dp-btn--sm"
          onClick={() => onResolve(alert.id)}
          type="button"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>lock_open</span>
          Levantar / Override
        </button>
      </div>
    </div>
  );
}

export function RiskDashboardPage() {
  const navigate    = useNavigate();
  const { data: alerts, isLoading } = useAlerts();
  const resolveMut  = useResolveAlert();
  const evaluateMut = useEvaluateOperation();

  const [evalOpId, setEvalOpId]     = useState('');
  const [lastResult, setLastResult] = useState<EvaluationResult | null>(null);
  const [resolvedOpId, setResolvedOpId] = useState<string | null>(null);

  const handleResolve = async (alertId: string) => {
    const target = alerts?.find((a) => a.id === alertId);
    const notes  = prompt('Justificación para levantar el bloqueo:');
    if (!notes || notes.length < 5) {
      alert('Debe proveer una justificación válida (> 5 caracteres)');
      return;
    }
    await resolveMut.mutateAsync({ alertId, action: 'resolved', notes });
    if (target?.operationId) setResolvedOpId(String(target.operationId));
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalOpId.trim()) return;
    const result = await evaluateMut.mutateAsync(evalOpId.trim());
    setLastResult(result);
  };

  const alertCount = alerts?.length ?? 0;

  return (
    <div className="dp-page">
      {/* Header */}
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Motor de Control</span>
          <h1 className="dp-title">Riesgo y Auditoría Cross-WMS</h1>
          <p className="dp-sub">Monitoreo de discrepancias WMS vs SIDUNEA y alertas operativas en tiempo real.</p>
          <div className="dp-divider" />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className={`dp-badge ${alertCount > 0 ? 'dp-badge--error' : 'dp-badge--success'}`} style={{ fontSize: 12, padding: '5px 12px' }}>
            {alertCount} alerta{alertCount !== 1 ? 's' : ''} activa{alertCount !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Evaluación */}
      <div className="dp-card" style={{ marginBottom: 24 }}>
        <div className="dp-card-header">
          <h2 className="dp-card-title">
            <span className="material-symbols-outlined">search_check</span>
            Evaluar Operación
          </h2>
        </div>
        <form onSubmit={handleEvaluate} style={{ display: 'flex', gap: 10 }}>
          <input
            className="dp-input"
            type="text"
            placeholder="ID de operación (ej: 1042)"
            value={evalOpId}
            onChange={(e) => setEvalOpId(e.target.value)}
          />
          <button
            className="dp-btn dp-btn--primary"
            type="submit"
            disabled={evaluateMut.isPending || !evalOpId.trim()}
          >
            {evaluateMut.isPending ? 'Evaluando…' : 'Evaluar'}
          </button>
        </form>
        {lastResult && (
          <div className={`dp-alert ${lastResult.status === 'passed' ? 'dp-alert--success' : 'dp-alert--warning'}`} style={{ marginTop: 12 }}>
            <span className="material-symbols-outlined">
              {lastResult.status === 'passed' ? 'check_circle' : 'warning'}
            </span>
            <span>
              {lastResult.status === 'passed'
                ? `Op. #${lastResult.operationId} — Sin discrepancias detectadas.`
                : `Op. #${lastResult.operationId} — ${lastResult.alertsGenerated} alerta(s) generada(s).`}
            </span>
          </div>
        )}
      </div>

      {/* Alerta resuelta */}
      {resolvedOpId && (
        <div className="dp-alert dp-alert--success" style={{ marginBottom: 20 }}>
          <span className="material-symbols-outlined">check_circle</span>
          <span style={{ flex: 1 }}>Alerta resuelta correctamente — Op. #{resolvedOpId}</span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              className="dp-btn dp-btn--link dp-btn--sm"
              onClick={() => navigate(`/dashboard/operations/cases/${resolvedOpId}`)}
              type="button"
            >
              Ver Expediente ↗
            </button>
            <button
              className="dp-btn dp-btn--link dp-btn--sm"
              onClick={() => setResolvedOpId(null)}
              type="button"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Alertas */}
      {isLoading ? (
        <div className="dp-loading">
          <div className="dp-loading-spinner" />
          <p>Cargando alertas…</p>
        </div>
      ) : !alertCount ? (
        <div className="dp-card">
          <div className="dp-empty">
            <span className="material-symbols-outlined">verified_user</span>
            <h3>Sin alertas activas</h3>
            <p>El recinto opera con normalidad. No hay discrepancias detectadas en este momento.</p>
          </div>
        </div>
      ) : (
        <div className="dp-stack">
          {alerts!.map((alert) => (
            <AlertCard key={alert.id} alert={alert} onResolve={handleResolve} />
          ))}
        </div>
      )}
    </div>
  );
}
