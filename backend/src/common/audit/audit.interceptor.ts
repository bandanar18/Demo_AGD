import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap, catchError, throwError } from 'rxjs';
import * as crypto from 'node:crypto';

import { RBAC_METADATA_KEY, RbacRequirement } from '../rbac/rbac.decorator';
import { ICurrentUser } from '../auth/current-user.decorator';
import { AuditService } from './audit.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const method = req.method as string;

    if (!MUTATING_METHODS.has(method)) {
      return next.handle();
    }

    const requirement = this.reflector.getAllAndOverride<RbacRequirement | undefined>(
      RBAC_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    const user = req.user as ICurrentUser | undefined;
    const correlationId = (req.headers['x-correlation-id'] as string) ?? crypto.randomUUID();
    req.correlationId = correlationId;

    const baseEntry = {
      userId: user?.sub ?? null,
      actorPartnerId: user?.partner_id ?? null,
      roleCodes: user?.roles ?? [],
      modelName: requirement?.model ?? `route:${req.route?.path ?? req.url}`,
      action: `${method} ${req.route?.path ?? req.url}`,
      permission: requirement?.permission ?? null,
      correlationId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] as string | undefined,
      source: 'api',
      metadata: {
        query: req.query,
        params: req.params,
      },
    };

    return next.handle().pipe(
      tap((data: unknown) => {
        this.audit
          .record({
            ...baseEntry,
            result: 'success',
            stateAfter: this.safeJson(data),
          })
          .catch((err) => this.logger.error('Audit record failed', err));
      }),
      catchError((err) => {
        this.audit
          .record({
            ...baseEntry,
            result: err?.status === 403 ? 'denied' : 'error',
            errorMessage: err?.message ?? 'unknown',
          })
          .catch((auditErr) => this.logger.error('Audit record failed', auditErr));
        return throwError(() => err);
      }),
    );
  }

  private safeJson(value: unknown): Record<string, unknown> | null {
    if (value == null) return null;
    if (typeof value !== 'object') return { value };
    try {
      return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
