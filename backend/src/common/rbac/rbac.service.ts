import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { IrModelAccess } from './entities/ir-model-access.entity';
import { IrRule } from './entities/ir-rule.entity';
import { ResGroup } from '../../modules/groups/entities/res-group.entity';
import { RbacPermission } from './rbac.decorator';

@Injectable()
export class RbacService {
  private readonly logger = new Logger(RbacService.name);

  constructor(
    @InjectRepository(IrModelAccess)
    private readonly accessRepo: Repository<IrModelAccess>,
    @InjectRepository(IrRule) private readonly ruleRepo: Repository<IrRule>,
    @InjectRepository(ResGroup) private readonly groupRepo: Repository<ResGroup>,
  ) {}

  async hasPermission(
    roles: string[],
    model: string,
    permission: RbacPermission,
  ): Promise<boolean> {
    if (!roles.length) return false;

    const groups = await this.groupRepo
      .createQueryBuilder('g')
      .select(['g.id', 'g.name'])
      .where('g.name IN (:...names)', { names: roles })
      .andWhere('g.active = true')
      .getMany();

    if (!groups.length) return false;
    const groupIds = groups.map((g) => g.id);

    const column = this.columnForPermission(permission);

    const access = await this.accessRepo
      .createQueryBuilder('a')
      .where('a.modelName = :model', { model })
      .andWhere('a.active = true')
      .andWhere('a.groupId IN (:...groupIds)', { groupIds })
      .andWhere(`a.${column} = true`)
      .limit(1)
      .getOne();

    return !!access;
  }

  /**
   * Carga las reglas ABAC aplicables al usuario para un modelo + permiso.
   * El consumer (servicio) interpreta domain_filter JSONB y construye el filtro.
   * Estructura ejemplo de domain_filter:
   *   { "company_id": "$user.company_id", "assigned_user_id": "$user.sub" }
   */
  async loadRulesForModel(model: string, _roles: string[]): Promise<IrRule[]> {
    return this.ruleRepo
      .createQueryBuilder('r')
      .where('r.modelName = :model', { model })
      .andWhere('r.active = true')
      .getMany();
  }

  private columnForPermission(p: RbacPermission): string {
    switch (p) {
      case 'read':
        return 'permRead';
      case 'write':
        return 'permWrite';
      case 'create':
        return 'permCreate';
      case 'unlink':
        return 'permUnlink';
    }
  }
}
