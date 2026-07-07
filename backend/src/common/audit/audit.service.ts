import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditResult, MarketplaceAuditLog } from './entities/audit-log.entity';

export interface AuditEntry {
  userId?: string | null;
  actorPartnerId?: string | null;
  companyId?: string | null;
  roleCodes?: string[];
  modelName: string;
  recordId?: string | null;
  recordUuid?: string | null;
  action: string;
  permission?: string | null;
  stateBefore?: Record<string, unknown> | null;
  stateAfter?: Record<string, unknown> | null;
  diff?: Record<string, unknown> | null;
  correlationId?: string | null;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  source?: string;
  result?: AuditResult;
  errorMessage?: string | null;
  logisticsCaseId?: string | null;
  logisticsCaseUuid?: string | null;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(MarketplaceAuditLog)
    private readonly repo: Repository<MarketplaceAuditLog>,
  ) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.repo.manager.query(
        `INSERT INTO marketplace.marketplace_audit_log
           (user_id, actor_partner_id, company_id, role_codes, model_name, record_id, record_uuid,
            action, permission, state_before, state_after, diff, correlation_id, request_id,
            ip_address, user_agent, source, result, error_message, logistics_case_id,
            logistics_case_uuid, metadata)
         VALUES
           ($1, $2, $3, $4, $5, $6, $7,
            $8, $9, $10::jsonb, $11::jsonb, $12::jsonb, $13, $14,
            $15, $16, $17, $18, $19, $20,
            $21, $22::jsonb)`,
        [
          entry.userId ?? null,
          entry.actorPartnerId ?? null,
          entry.companyId ?? null,
          entry.roleCodes ?? [],
          entry.modelName,
          entry.recordId ?? null,
          entry.recordUuid ?? null,
          entry.action,
          entry.permission ?? null,
          entry.stateBefore ? JSON.stringify(entry.stateBefore) : null,
          entry.stateAfter ? JSON.stringify(entry.stateAfter) : null,
          entry.diff ? JSON.stringify(entry.diff) : null,
          entry.correlationId ?? null,
          entry.requestId ?? null,
          entry.ipAddress ?? null,
          entry.userAgent ?? null,
          entry.source ?? 'api',
          entry.result ?? 'success',
          entry.errorMessage ?? null,
          entry.logisticsCaseId ?? null,
          entry.logisticsCaseUuid ?? null,
          JSON.stringify(entry.metadata ?? {}),
        ],
      );
    } catch (err) {
      console.warn('[AuditService] No se pudo registrar auditoria:', (err as Error).message);
    }
  }
}
