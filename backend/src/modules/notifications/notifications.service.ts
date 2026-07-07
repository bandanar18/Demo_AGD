import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  link?: string;
  createdAt: string;
}

@Injectable()
export class NotificationsService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async getNotifications(userId: number): Promise<AppNotification[]> {
    const results: AppNotification[] = [];

    // 1. Active risk alerts (columns: rule_name, rule_code, severity, description, status)
    try {
      const alerts = await this.ds.query(`
        SELECT id, rule_name, rule_code, severity, description, created_at
        FROM marketplace.marketplace_risk_alert
        WHERE status = 'active'
        ORDER BY created_at DESC
        LIMIT 10
      `);
      for (const a of alerts) {
        results.push({
          id: `risk-${a.id}`,
          title: `Alerta de Riesgo: ${a.rule_name ?? a.rule_code ?? 'Detectada'}`,
          message: a.description ?? 'Revisar alerta de riesgo activa',
          type: a.severity === 'high' || a.severity === 'critical' ? 'error' : 'warning',
          link: '/dashboard/risk/alerts',
          createdAt: a.created_at,
        });
      }
    } catch { /* table may not exist yet */ }

    // 2. Pending quotations (columns: status, reference_number, client_id, provider_id)
    try {
      const quotes = await this.ds.query(`
        SELECT q.id, q.status, q.reference_number, q.created_at
        FROM marketplace.marketplace_quotation q
        WHERE q.status IN ('pending', 'sent', 'draft')
        ORDER BY q.created_at DESC
        LIMIT 10
      `);
      for (const q of quotes) {
        results.push({
          id: `quote-${q.id}`,
          title: 'Nueva Solicitud de Cotización',
          message: `Cotización ${q.reference_number ?? q.id} en estado "${q.status}" — requiere respuesta`,
          type: 'info',
          link: '/dashboard/quotations/provider',
          createdAt: q.created_at,
        });
      }
    } catch { /* table may not exist yet */ }

    // 3. Provider documents — marketplace_provider_document table not yet available, skip

    // Sort all combined results by date desc, cap at 20
    results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return results.slice(0, 20);
  }
}
