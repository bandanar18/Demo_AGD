import { Injectable } from '@nestjs/common';
import { ICurrentUser } from '../auth/current-user.decorator';
import { IrRule } from './entities/ir-rule.entity';
import { RbacService } from './rbac.service';
import { RbacPermission } from './rbac.decorator';

/**
 * Resolver de domain_filter JSONB estilo ir_rule.
 * Soporta placeholders:
 *   "$user.sub"         -> id del usuario
 *   "$user.partner_id"  -> partner del usuario
 *   "$user.roles"       -> roles del usuario
 *   valor literal       -> se compara directo
 *
 * Cada par clave/valor del domain_filter se traduce en condición AND
 * sobre los atributos del registro.
 */
@Injectable()
export class AbacPolicy {
  constructor(private readonly rbac: RbacService) {}

  async buildFilters(
    model: string,
    permission: RbacPermission,
    user: ICurrentUser,
  ): Promise<Record<string, unknown>> {
    const rules = await this.rbac.loadRulesForModel(model, user.roles);
    if (!rules.length) return {};

    const merged: Record<string, unknown> = {};
    for (const rule of rules) {
      if (!this.ruleAppliesToPermission(rule, permission)) continue;
      for (const [key, raw] of Object.entries(rule.domainFilter ?? {})) {
        merged[key] = this.resolveValue(raw, user);
      }
    }
    return merged;
  }

  private ruleAppliesToPermission(rule: IrRule, p: RbacPermission): boolean {
    switch (p) {
      case 'read':
        return rule.permRead;
      case 'write':
        return rule.permWrite;
      case 'create':
        return rule.permCreate;
      case 'unlink':
        return rule.permUnlink;
    }
  }

  private resolveValue(raw: unknown, user: ICurrentUser): unknown {
    if (typeof raw !== 'string') return raw;
    if (!raw.startsWith('$user.')) return raw;
    const path = raw.slice('$user.'.length);
    return (user as unknown as Record<string, unknown>)[path];
  }
}
