import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { IrConfigParameter, ConfigValueType } from './entities/ir-config-parameter.entity';
import { FeatureFlag } from './entities/feature-flag.entity';

@Injectable()
export class ConfigParamsService {
  constructor(
    @InjectRepository(IrConfigParameter) private readonly paramRepo: Repository<IrConfigParameter>,
    @InjectRepository(FeatureFlag) private readonly flagRepo: Repository<FeatureFlag>,
  ) {}

  async getValue<T = unknown>(key: string, fallback?: T): Promise<T | undefined> {
    const row = await this.paramRepo.findOne({ where: { key, active: true } });
    if (!row) return fallback;
    return this.castValue(row.value, row.valueType) as T;
  }

  listParams(prefix?: string) {
    if (prefix) {
      return this.paramRepo
        .createQueryBuilder('p')
        .where('p.key LIKE :prefix', { prefix: `${prefix}%` })
        .andWhere('p.active = true')
        .orderBy('p.key', 'ASC')
        .getMany();
    }
    return this.paramRepo.find({ where: { active: true }, order: { key: 'ASC' } });
  }

  async isFeatureEnabled(key: string): Promise<boolean> {
    const flag = await this.flagRepo.findOne({ where: { key } });
    return !!flag?.enabled;
  }

  listFlags() {
    return this.flagRepo.find({ order: { key: 'ASC' } });
  }

  private castValue(raw: string | null, type: ConfigValueType): unknown {
    if (raw == null) return null;
    switch (type) {
      case 'integer':
        return parseInt(raw, 10);
      case 'float':
        return parseFloat(raw);
      case 'boolean':
        return raw.toLowerCase() === 'true';
      case 'json':
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      case 'date':
      case 'datetime':
        return new Date(raw);
      default:
        return raw;
    }
  }
}
