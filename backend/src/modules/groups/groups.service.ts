import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ResGroup } from './entities/res-group.entity';

@Injectable()
export class GroupsService {
  constructor(@InjectRepository(ResGroup) private readonly repo: Repository<ResGroup>) {}

  list(category?: string): Promise<ResGroup[]> {
    return this.repo.find({
      where: category ? { category, active: true } : { active: true },
      order: { category: 'ASC', name: 'ASC' },
    });
  }
}
