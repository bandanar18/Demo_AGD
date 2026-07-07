import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ResUser } from './entities/res-user.entity';
import { ResPartner } from './entities/res-partner.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(ResUser) private readonly repo: Repository<ResUser>,
    @InjectRepository(ResPartner) private readonly partnerRepo: Repository<ResPartner>,
  ) {}

  async findById(id: string): Promise<ResUser> {
    const user = await this.repo.findOne({ where: { id, active: true } });
    if (!user) throw new NotFoundException('Usuario no encontrado.');
    return user;
  }

  list(limit = 50, offset = 0): Promise<ResUser[]> {
    return this.repo.find({
      where: { active: true },
      take: limit,
      skip: offset,
      order: { id: 'ASC' },
    });
  }

  /**
   * Returns all company partners the user belongs to via active memberships.
   * Used for GET /api/v1/me/companies.
   */
  async getMyCompanies(userId: string): Promise<ResPartner[]> {
    return this.partnerRepo
      .createQueryBuilder('p')
      .innerJoin(
        'marketplace.marketplace_company_membership',
        'm',
        'm.partner_id = p.id AND m.user_id = :uid AND m.status = :st',
        { uid: userId, st: 'active' },
      )
      .where('p.company_type = :ct', { ct: 'company' })
      .andWhere('p.active = true')
      .getMany();
  }

  /**
   * Returns raw memberships (partner_id + role_scope + status).
   * Used for GET /api/v1/me/memberships.
   */
  async getMyMemberships(userId: string): Promise<{
    partnerId: string;
    roleScope: string;
    status: string;
  }[]> {
    const rows = await this.partnerRepo
      .createQueryBuilder('p')
      .select([
        'm.partner_id AS "partnerId"',
        'm.role_scope AS "roleScope"',
        'm.status AS "status"',
      ])
      .innerJoin(
        'marketplace.marketplace_company_membership',
        'm',
        'm.partner_id = p.id AND m.user_id = :uid',
        { uid: userId },
      )
      .getRawMany();
    return rows;
  }
}
