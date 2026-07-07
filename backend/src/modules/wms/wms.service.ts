import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AgdZone } from './entities/agd-zone.entity';
import { AgdLocation } from './entities/agd-location.entity';
import { AgdInventory } from './entities/agd-inventory.entity';
import { ScaleTicket } from './entities/scale-ticket.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';
import { CreateLocationDto, RegisterReceptionDto, RelocateInventoryDto, DispatchInventoryDto } from './dto/wms.dto';

@Injectable()
export class WmsService {
  constructor(
    @InjectRepository(AgdZone) private readonly zoneRepo: Repository<AgdZone>,
    @InjectRepository(AgdLocation) private readonly locationRepo: Repository<AgdLocation>,
    @InjectRepository(AgdInventory) private readonly inventoryRepo: Repository<AgdInventory>,
    @InjectRepository(ScaleTicket) private readonly scaleTicketRepo: Repository<ScaleTicket>,
    @InjectRepository(InventoryMovement) private readonly movementRepo: Repository<InventoryMovement>,
  ) {}

  /**
   * El WMS guarda provider_id como id de marketplace_provider (FK), pero el
   * usuario llega con su partner_id. Resolvemos los proveedores que pertenecen
   * a ese partner. Si no posee ninguno, usamos el propio partnerId como respaldo.
   */
  private async resolveProviderIds(partnerId: number | string): Promise<number[]> {
    const rows = await this.zoneRepo.manager.query(
      'SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $1 AND deleted_at IS NULL',
      [Number(partnerId)],
    );
    const ids = rows.map((r: { id: string | number }) => Number(r.id));
    return ids.length ? ids : [Number(partnerId)];
  }

  async getLocations(partnerId: number) {
    const ids = await this.resolveProviderIds(partnerId);
    const zones = await this.zoneRepo.find({
      where: [{ providerId: In(ids) }, { agdProfileId: In(ids) }],
      order: { code: 'ASC' },
    });

    const zoneIds = zones.map((z) => z.id);
    if (zoneIds.length === 0) return { zones: [], locations: [] };

    const locations = await this.locationRepo
      .createQueryBuilder('loc')
      .where('loc.zone_id IN (:...zoneIds)', { zoneIds })
      .andWhere('loc.active = true')
      .orderBy('loc.code', 'ASC')
      .getMany();

    return { zones, locations };
  }

  async createLocation(providerId: number, dto: CreateLocationDto) {
    const loc = this.locationRepo.create({
      zoneId: parseInt(dto.zoneId, 10),
      code: dto.code,
      name: dto.name,
      locationType: dto.locationType,
      occupied: false,
    });
    return this.locationRepo.save(loc);
  }

  async registerReception(partnerId: number, operatorId: number, dto: RegisterReceptionDto) {
    const [providerId] = await this.resolveProviderIds(partnerId);
    const netWeight = dto.grossWeightKg - dto.tareWeightKg;
    if (netWeight <= 0) throw new BadRequestException('Peso neto inválido');

    let differencePct: number | null = null;
    let toleranceExceeded = false;

    if (dto.declaredWeightKg) {
      differencePct = Math.abs((netWeight - dto.declaredWeightKg) / dto.declaredWeightKg) * 100;
      toleranceExceeded = differencePct > 5;
    }

    const ticketNumber = `ROM-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;
    const scaleTicket = this.scaleTicketRepo.create({
      ticketNumber,
      grossWeightKg: dto.grossWeightKg.toFixed(3),
      tareKg: dto.tareWeightKg.toFixed(3),
      netWeightKg: netWeight.toFixed(3),
      declaredWeightKg: dto.declaredWeightKg?.toFixed(3) ?? null,
      differencePct: differencePct != null ? differencePct.toFixed(3) : null,
      tolerancePct: '5.000',
      toleranceExceeded,
      scaleOperatorId: operatorId,
    });
    const savedTicket = await this.scaleTicketRepo.save(scaleTicket);

    const importOpId = parseInt(dto.importOperationId, 10);
    const weightPerItem = (netWeight / dto.items.length).toFixed(3);

    const inventoryItems = await Promise.all(
      dto.items.map((item) => {
        const inv = this.inventoryRepo.create({
          providerId,
          importOperationId: importOpId,
          receptionActId: savedTicket.id,
          itemType: item.itemType,
          itemReference: item.itemReference,
          quantity: item.quantity,
          weightKg: weightPerItem,
          status: 'stored',
          inventoryStatus: 'stored',
          entryAt: new Date(),
        });
        return this.inventoryRepo.save(inv);
      }),
    );

    return {
      success: true,
      ticketNumber: savedTicket.ticketNumber,
      netWeightKg: netWeight,
      differencePct,
      toleranceExceeded,
      status: toleranceExceeded ? 'flagged' : 'approved',
      generatedInventory: inventoryItems,
    };
  }

  async getInventory(partnerId: number) {
    const providerIds = await this.resolveProviderIds(partnerId);
    const items = await this.inventoryRepo
      .createQueryBuilder('inv')
      .leftJoin(AgdLocation, 'loc', 'loc.id = inv.location_id')
      .where('inv.provider_id IN (:...providerIds)', { providerIds })
      .andWhere('inv.deleted_at IS NULL')
      .select([
        'inv.id AS id',
        'inv.item_type AS item_type',
        'inv.item_reference AS item_reference',
        'inv.quantity AS quantity',
        'inv.weight_kg AS weight_kg',
        'inv.status AS status',
        'inv.inventory_status AS inventory_status',
        'inv.entry_at AS entry_at',
        'loc.code AS loc_code',
        'loc.name AS loc_name',
      ])
      .orderBy('inv.created_at', 'DESC')
      .getRawMany();

    return items.map((r) => ({
      id: Number(r.id),
      itemType: r.item_type,
      itemReference: r.item_reference,
      quantity: r.quantity,
      weightKg: r.weight_kg ? parseFloat(r.weight_kg) : null,
      status: r.status,
      inventoryStatus: r.inventory_status,
      entryAt: r.entry_at,
      location: r.loc_code ? { code: r.loc_code, name: r.loc_name } : null,
    }));
  }

  async relocateInventory(partnerId: number, operatorId: number, dto: RelocateInventoryDto) {
    const providerIds = await this.resolveProviderIds(partnerId);
    const invId = parseInt(dto.inventoryId, 10);
    const toLocId = parseInt(dto.toLocationId, 10);

    const inv = await this.inventoryRepo.findOne({
      where: { id: invId, providerId: In(providerIds) },
    });
    if (!inv) throw new NotFoundException('Ítem de inventario no encontrado');

    const fromLocationId = inv.locationId;

    inv.locationId = toLocId;
    await this.inventoryRepo.save(inv);

    if (fromLocationId) {
      await this.locationRepo.update({ id: fromLocationId }, { occupied: false });
    }
    await this.locationRepo.update({ id: toLocId }, { occupied: true });

    const mov = this.movementRepo.create({
      inventoryId: invId,
      fromLocationId,
      toLocationId: toLocId,
      operatorId,
      movementType: 'relocation',
      reason: dto.reason ?? null,
    });
    await this.movementRepo.save(mov);

    return {
      success: true,
      message: 'Ubicación actualizada',
      inventoryId: invId,
      newLocationId: toLocId,
    };
  }

  async dispatchInventory(partnerId: number, operatorId: number, dto: DispatchInventoryDto) {
    const providerIds = await this.resolveProviderIds(partnerId);
    const invIds = dto.inventoryIds.map((id) => parseInt(id, 10));
    const exportOpId = dto.exportOperationId ? parseInt(dto.exportOperationId, 10) : null;

    const items = await this.inventoryRepo
      .createQueryBuilder('inv')
      .where('inv.id IN (:...invIds)', { invIds })
      .andWhere('inv.provider_id IN (:...providerIds)', { providerIds })
      .andWhere('inv.deleted_at IS NULL')
      .getMany();

    if (items.length === 0) throw new NotFoundException('Ningún ítem de inventario encontrado');

    const now = new Date();

    for (const inv of items) {
      const fromLocationId = inv.locationId;
      inv.status = 'dispatched';
      inv.inventoryStatus = 'dispatched';
      inv.exitAt = now;
      if (exportOpId) inv.exportOperationId = exportOpId;
      await this.inventoryRepo.save(inv);

      if (fromLocationId) {
        await this.locationRepo.update({ id: fromLocationId }, { occupied: false });
      }

      const mov = this.movementRepo.create({
        inventoryId: inv.id,
        fromLocationId,
        toLocationId: null,
        operatorId,
        movementType: 'dispatch',
        reason: dto.reason,
      });
      await this.movementRepo.save(mov);
    }

    return {
      success: true,
      dispatched: items.length,
      itemIds: items.map((i) => i.id),
      dispatchedAt: now,
    };
  }

  async getMovements(partnerId: number, inventoryId?: number) {
    const providerIds = await this.resolveProviderIds(partnerId);
    const qb = this.movementRepo
      .createQueryBuilder('m')
      .innerJoin(AgdInventory, 'inv', 'inv.id = m.inventory_id')
      .where('inv.provider_id IN (:...providerIds)', { providerIds })
      .andWhere('inv.deleted_at IS NULL')
      .select([
        'm.id AS id',
        'm.inventory_id AS inventory_id',
        'm.movement_type AS movement_type',
        'm.reason AS reason',
        'inv.item_reference AS item_reference',
        'inv.item_type AS item_type',
      ])
      .orderBy('m.id', 'DESC')
      .limit(100);

    if (inventoryId) qb.andWhere('m.inventory_id = :inventoryId', { inventoryId });

    const rows = await qb.getRawMany();
    return rows.map((r) => ({
      id: Number(r.id),
      inventoryId: Number(r.inventory_id),
      movementType: r.movement_type,
      reason: r.reason,
      itemReference: r.item_reference,
      itemType: r.item_type,
    }));
  }

  async getScaleTickets(caseId?: number) {
    if (caseId) {
      return this.scaleTicketRepo.find({ where: { caseId }, order: { weighedAt: 'DESC' } });
    }
    return this.scaleTicketRepo.find({ order: { weighedAt: 'DESC' }, take: 50 });
  }
}
