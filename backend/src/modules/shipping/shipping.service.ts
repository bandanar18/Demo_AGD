import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vessel } from '../sidunea/entities/vessel.entity';
import { Voyage } from '../sidunea/entities/voyage.entity';
import { SiduneaStatusLog } from '../sidunea/entities/sidunea-status-log.entity';

@Injectable()
export class ShippingService {
  constructor(
    @InjectRepository(Vessel) private readonly vesselRepo: Repository<Vessel>,
    @InjectRepository(Voyage) private readonly voyageRepo: Repository<Voyage>,
    @InjectRepository(SiduneaStatusLog) private readonly statusLogRepo: Repository<SiduneaStatusLog>,
  ) {}

  // ─── Vessels ───────────────────────────────────────────────────────────────

  async getVessels(providerId?: number) {
    const qb = this.vesselRepo.createQueryBuilder('v').where('v.deleted_at IS NULL');
    if (providerId) qb.andWhere('v.provider_id = :providerId', { providerId });
    return qb.orderBy('v.name', 'ASC').getMany();
  }

  async getVesselById(id: number) {
    const vessel = await this.vesselRepo.findOne({ where: { id, active: true } });
    if (!vessel) throw new NotFoundException('Buque no encontrado');
    return vessel;
  }

  async createVessel(providerId: number, dto: Partial<Vessel>) {
    const vessel = this.vesselRepo.create({ ...dto, providerId });
    return this.vesselRepo.save(vessel);
  }

  async updateVessel(id: number, dto: Partial<Vessel>) {
    const vessel = await this.getVesselById(id);
    Object.assign(vessel, dto);
    return this.vesselRepo.save(vessel);
  }

  async deleteVessel(id: number) {
    const vessel = await this.getVesselById(id);
    vessel.active = false;
    vessel.deletedAt = new Date();
    await this.vesselRepo.save(vessel);
    return { success: true };
  }

  // ─── Voyages ───────────────────────────────────────────────────────────────

  async getVoyages(providerId?: number, vesselId?: number) {
    const qb = this.voyageRepo.createQueryBuilder('v')
      .where('v.deleted_at IS NULL')
      .orderBy('v.eta', 'ASC');
    if (providerId) qb.andWhere('v.provider_id = :providerId', { providerId });
    if (vesselId)   qb.andWhere('v.vessel_id = :vesselId', { vesselId });
    return qb.getMany();
  }

  async getVoyageById(id: number) {
    const voyage = await this.voyageRepo.findOne({ where: { id, active: true } });
    if (!voyage) throw new NotFoundException('Viaje no encontrado');
    return voyage;
  }

  async createVoyage(providerId: number, dto: Partial<Voyage>) {
    const voyage = this.voyageRepo.create({ ...dto, providerId });
    return this.voyageRepo.save(voyage);
  }

  async updateVoyage(id: number, dto: Partial<Voyage>) {
    const voyage = await this.getVoyageById(id);
    Object.assign(voyage, dto);
    return this.voyageRepo.save(voyage);
  }

  // ─── SIDUNEA Canal Status Log ───────────────────────────────────────────────

  async getCanalHistory(operationId: number) {
    return this.statusLogRepo.find({
      where: [
        { importOperationId: operationId },
        { exportOperationId: operationId },
      ],
      order: { occurredAt: 'DESC' },
    });
  }

  async registerCanalStatus(dto: {
    operationId: number;
    isImport: boolean;
    canal: string;
    statusType: string;
    duaNumber?: string;
    payload?: Record<string, any>;
    recordedBy: number;
  }) {
    const log = this.statusLogRepo.create({
      importOperationId: dto.isImport ? dto.operationId : null,
      exportOperationId: !dto.isImport ? dto.operationId : null,
      statusType: dto.statusType,
      canal: dto.canal,
      duaNumber: dto.duaNumber ?? null,
      payload: dto.payload ?? {},
      isOfficial: false,
      recordedBy: dto.recordedBy,
    });
    return this.statusLogRepo.save(log);
  }
}
