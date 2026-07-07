import { SetMetadata } from '@nestjs/common';

export type RbacPermission = 'read' | 'write' | 'create' | 'unlink';

export const RBAC_METADATA_KEY = 'rbac.permission';

export interface RbacRequirement {
  model: string;
  permission: RbacPermission;
}

/**
 * Declara qué modelo y qué permiso requiere el endpoint.
 * El RbacGuard consulta odoo_ref.ir_model_access en runtime.
 * No se hardcodean roles aquí — los grupos autorizados están en BD.
 */
export const RequirePermission = (model: string, permission: RbacPermission) =>
  SetMetadata(RBAC_METADATA_KEY, { model, permission } as RbacRequirement);
