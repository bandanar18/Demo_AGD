import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { TransportOrder } from './entities/transport-order.entity';
import { TransportTracking } from './entities/transport-tracking.entity';
import { GateControl } from './entities/gate-control.entity';
import { Vehicle } from './entities/vehicle.entity';
import { Driver } from './entities/driver.entity';
import { TosSlot } from './entities/tos-slot.entity';
import { TosAppointment } from './entities/tos-appointment.entity';
import { CreateVehicleDto, CreateDriverDto, BookAppointmentDto, RegisterGateDto, CreateSlotDto, UpdateTransportOrderStatusDto, AssignTransportOrderDto } from './dto/tos.dto';

@Injectable()
export class TosService {
  constructor(
    @InjectRepository(TransportOrder) private readonly transportOrderRepo: Repository<TransportOrder>,
    @InjectRepository(TransportTracking) private readonly trackingRepo: Repository<TransportTracking>,
    @InjectRepository(GateControl) private readonly gateRepo: Repository<GateControl>,
    @InjectRepository(Vehicle) private readonly vehicleRepo: Repository<Vehicle>,
    @InjectRepository(Driver) private readonly driverRepo: Repository<Driver>,
    @InjectRepository(TosSlot) private readonly slotRepo: Repository<TosSlot>,
    @InjectRepository(TosAppointment) private readonly appointmentRepo: Repository<TosAppointment>,
  ) {}

  /** El usuario llega con su partner_id; los datos (vehículos, choferes, slots) usan
   *  el id de marketplace_provider. Resolvemos los proveedores de ese partner. */
  private async resolveProviderIds(partnerId: number | string): Promise<number[]> {
    const rows = await this.vehicleRepo.manager.query(
      'SELECT id FROM marketplace.marketplace_provider WHERE partner_id = $1 AND deleted_at IS NULL',
      [Number(partnerId)],
    );
    const ids = rows.map((r: { id: string | number }) => Number(r.id));
    return ids.length ? ids : [Number(partnerId)];
  }

  private async resolvePrimaryProviderId(partnerId: number | string): Promise<number> {
    const ids = await this.resolveProviderIds(partnerId);
    return ids[0];
  }

  private mapTransportOrder(order: TransportOrder, extra?: { vehiclePlate?: string | null; driverName?: string | null }) {
    return {
      id: Number(order.id),
      orderNumber: order.transportOrderNumber,
      status: order.state,
      originCity: order.origin?.city ?? order.origin?.name ?? null,
      destinationCity: order.destination?.city ?? order.destination?.name ?? null,
      carrierProviderId: order.carrierProviderId ? Number(order.carrierProviderId) : null,
      vehicleId: order.vehicleId ? Number(order.vehicleId) : null,
      driverId: order.driverId ? Number(order.driverId) : null,
      vehiclePlate: extra?.vehiclePlate ?? null,
      driverName: extra?.driverName ?? null,
      scheduledAt: order.scheduledPickupAt,
      createdAt: order.createdAt,
    };
  }

  async getTransportOrders(partnerId: number) {
    const providerIds = await this.resolveProviderIds(partnerId);
    if (!providerIds.length) return [];
    const rows = await this.transportOrderRepo.manager.query(
      `SELECT t.id, t.transport_order_number, t.state, t.origin, t.destination,
              t.carrier_provider_id, t.vehicle_id, t.driver_id, t.scheduled_pickup_at, t.created_at,
              v.plate_number AS vehicle_plate, d.full_name AS driver_name
         FROM marketplace.marketplace_transport_order t
         LEFT JOIN marketplace.marketplace_vehicle v ON v.id = t.vehicle_id
         LEFT JOIN marketplace.marketplace_driver d ON d.id = t.driver_id
        WHERE t.carrier_provider_id = ANY($1) AND t.active = true
        ORDER BY t.created_at DESC`,
      [providerIds],
    );
    return rows.map((r: any) => ({
      id: Number(r.id),
      orderNumber: r.transport_order_number,
      status: r.state,
      originCity: r.origin?.city ?? r.origin?.name ?? null,
      destinationCity: r.destination?.city ?? r.destination?.name ?? null,
      carrierProviderId: r.carrier_provider_id != null ? Number(r.carrier_provider_id) : null,
      vehicleId: r.vehicle_id != null ? Number(r.vehicle_id) : null,
      driverId: r.driver_id != null ? Number(r.driver_id) : null,
      vehiclePlate: r.vehicle_plate ?? null,
      driverName: r.driver_name ?? null,
      scheduledAt: r.scheduled_pickup_at,
      createdAt: r.created_at,
    }));
  }

  /** Operaciones (expedientes) reservables para el carrier: derivadas de sus
   *  órdenes de transporte que ya tienen una operación import/export vinculada.
   *  Alimenta el selector de "Reservar cita" (sin ids escritos a mano). */
  async getBookableOperations(partnerId: number) {
    const providerIds = await this.resolveProviderIds(partnerId);
    if (!providerIds.length) return [];
    const rows = await this.transportOrderRepo.manager.query(
      `SELECT t.transport_order_number AS transport_order_number,
              t.origin AS origin,
              t.destination AS destination,
              io.id AS import_operation_id,
              io.reference_number AS import_ref,
              eo.id AS export_operation_id,
              eo.reference_number AS export_ref
         FROM marketplace.marketplace_transport_order t
         LEFT JOIN marketplace.marketplace_import_operation io ON io.order_id = t.logistics_order_id
         LEFT JOIN marketplace.marketplace_export_operation eo ON eo.order_id = t.logistics_order_id
        WHERE t.carrier_provider_id = ANY($1) AND t.active = true
          AND (io.id IS NOT NULL OR eo.id IS NOT NULL)
        ORDER BY t.created_at DESC`,
      [providerIds],
    );
    return rows.map((r: any) => {
      const isImport = r.import_operation_id != null;
      const origin = r.origin?.city ?? r.origin?.name ?? null;
      const destination = r.destination?.city ?? r.destination?.name ?? null;
      return {
        operationId: Number(isImport ? r.import_operation_id : r.export_operation_id),
        operationType: isImport ? 'import' : 'export',
        referenceNumber: isImport ? r.import_ref : r.export_ref,
        transportOrderNumber: r.transport_order_number,
        route: origin || destination ? `${origin ?? '—'} → ${destination ?? '—'}` : null,
      };
    });
  }

  async getTransportOrderById(id: number, partnerId?: number) {
    const order = await this.transportOrderRepo.findOne({ where: { id, active: true } });
    if (!order) throw new NotFoundException('Orden de transporte no encontrada');
    if (partnerId) {
      const providerIds = await this.resolveProviderIds(partnerId);
      if (!order.carrierProviderId || !providerIds.includes(Number(order.carrierProviderId))) {
        throw new NotFoundException('Orden de transporte no encontrada');
      }
    }
    const [vehicle, driver, tracking] = await Promise.all([
      order.vehicleId ? this.vehicleRepo.findOne({ where: { id: Number(order.vehicleId) } }) : Promise.resolve(null),
      order.driverId ? this.driverRepo.findOne({ where: { id: Number(order.driverId) } }) : Promise.resolve(null),
      this.trackingRepo.find({ where: { transportOrderId: id }, order: { eventAt: 'DESC' } }),
    ]);
    return {
      ...this.mapTransportOrder(order, { vehiclePlate: vehicle?.plateNumber ?? null, driverName: driver?.fullName ?? null }),
      tracking,
    };
  }

  async updateTransportOrderStatus(id: number, partnerId: number, dto: UpdateTransportOrderStatusDto) {
    const order = await this.transportOrderRepo.findOne({ where: { id, active: true } });
    if (!order) throw new NotFoundException('Orden de transporte no encontrada');

    const providerIds = await this.resolveProviderIds(partnerId);
    if (!order.carrierProviderId || !providerIds.includes(Number(order.carrierProviderId))) {
      throw new NotFoundException('Orden de transporte no encontrada');
    }

    order.state = dto.status;
    if (dto.status === 'in_transit' && !order.actualPickupAt) order.actualPickupAt = new Date();
    if (dto.status === 'completed' && !order.actualDeliveryAt) order.actualDeliveryAt = new Date();
    await this.transportOrderRepo.save(order);

    // Al completar el viaje, la unidad (vehículo + chofer) vuelve a estar disponible.
    if (dto.status === 'completed') await this.freeAssignedUnit(order);

    await this.trackingRepo.save(this.trackingRepo.create({
      transportOrderId: id,
      status: dto.status,
      eventAt: new Date(),
      latitude: dto.latitude != null ? String(dto.latitude) : null,
      longitude: dto.longitude != null ? String(dto.longitude) : null,
      speedKph: dto.speedKph != null ? String(dto.speedKph) : null,
      source: 'carrier_portal',
      notes: dto.notes ?? null,
    }));

    return this.getTransportOrderById(id, partnerId);
  }

  /** Libera la unidad asignada a una orden (vehículo y chofer vuelven a 'available'). */
  private async freeAssignedUnit(order: TransportOrder) {
    if (order.vehicleId) await this.vehicleRepo.update({ id: Number(order.vehicleId) }, { status: 'available' });
    if (order.driverId) await this.driverRepo.update({ id: Number(order.driverId) }, { status: 'available' });
  }

  /** Asigna un vehículo + chofer a una orden de transporte y actualiza su estado. */
  async assignTransportOrder(id: number, partnerId: number, dto: AssignTransportOrderDto) {
    const order = await this.transportOrderRepo.findOne({ where: { id, active: true } });
    if (!order) throw new NotFoundException('Orden de transporte no encontrada');
    const providerIds = await this.resolveProviderIds(partnerId);
    if (!order.carrierProviderId || !providerIds.includes(Number(order.carrierProviderId))) {
      throw new NotFoundException('Orden de transporte no encontrada');
    }
    const vehicle = await this.vehicleRepo.findOne({ where: { id: dto.vehicleId, providerId: In(providerIds), active: true } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    const driver = await this.driverRepo.findOne({ where: { id: dto.driverId, providerId: In(providerIds), active: true } });
    if (!driver) throw new NotFoundException('Chofer no encontrado');

    // Si se reasigna, liberar la unidad anterior primero.
    await this.freeAssignedUnit(order);

    order.vehicleId = dto.vehicleId;
    order.driverId = dto.driverId;
    if (order.state === 'pending') order.state = 'assigned';
    await this.transportOrderRepo.save(order);

    vehicle.status = 'in_transit';
    await this.vehicleRepo.save(vehicle);
    driver.status = 'on_trip';
    await this.driverRepo.save(driver);

    await this.trackingRepo.save(this.trackingRepo.create({
      transportOrderId: id,
      status: order.state,
      eventAt: new Date(),
      source: 'carrier_portal',
      notes: `Unidad asignada: ${vehicle.plateNumber} · ${driver.fullName}`,
    }));

    return this.getTransportOrderById(id, partnerId);
  }

  async getGateEvents(operationId: number, direction?: string) {
    const qb = this.gateRepo
      .createQueryBuilder('g')
      .leftJoin(TosAppointment, 'a', 'a.id = g.appointment_id')
      .where('1=1');

    if (operationId) {
      qb.andWhere('(a.import_operation_id = :opId OR a.export_operation_id = :opId)', { opId: operationId });
    }
    if (direction) {
      qb.andWhere('g.event_type = :direction', { direction });
    }

    return qb.orderBy('g.recorded_at', 'DESC').getMany();
  }

  async getVehicles(partnerId: number) {
    const ids = await this.resolveProviderIds(partnerId);
    return this.vehicleRepo.find({ where: { providerId: In(ids), active: true }, order: { createdAt: 'DESC' } });
  }

  async createVehicle(partnerId: number, dto: CreateVehicleDto) {
    const providerId = await this.resolvePrimaryProviderId(partnerId);
    const vehicle = this.vehicleRepo.create({
      providerId,
      plateNumber: dto.plateNumber,
      vehicleType: dto.vehicleType,
      brand: dto.brand ?? null,
      status: 'available',
    });
    return this.vehicleRepo.save(vehicle);
  }

  async getDrivers(partnerId: number) {
    const ids = await this.resolveProviderIds(partnerId);
    return this.driverRepo.find({ where: { providerId: In(ids), active: true }, order: { createdAt: 'DESC' } });
  }

  async createDriver(partnerId: number, dto: CreateDriverDto) {
    const providerId = await this.resolvePrimaryProviderId(partnerId);
    const driver = this.driverRepo.create({
      providerId,
      identityDocument: dto.identityDocument,
      fullName: dto.fullName,
      licenseNumber: dto.licenseNumber ?? null,
      status: 'available',
    });
    return this.driverRepo.save(driver);
  }

  async getSlots() {
    return this.slotRepo.find({ where: { active: true }, order: { slotDate: 'ASC', startTime: 'ASC' } });
  }

  async getSlotsAdmin(partnerId: number) {
    const ids = await this.resolveProviderIds(partnerId);
    return this.slotRepo.find({
      where: { agdProviderId: In(ids) },
      order: { slotDate: 'DESC', startTime: 'ASC' },
      take: 200,
    });
  }

  async createSlot(partnerId: number, dto: CreateSlotDto) {
    const agdProviderId = await this.resolvePrimaryProviderId(partnerId);
    const slot = this.slotRepo.create({
      agdProviderId,
      slotDate: dto.slotDate,
      startTime: dto.startTime,
      endTime: dto.endTime,
      totalCapacity: dto.totalCapacity,
      bookedCount: 0,
    });
    return this.slotRepo.save(slot);
  }

  async toggleSlot(slotId: number, partnerId: number) {
    const providerIds = await this.resolveProviderIds(partnerId);
    const slot = await this.slotRepo.findOne({ where: { id: slotId, agdProviderId: In(providerIds) } });
    if (!slot) throw new NotFoundException('Cupo no encontrado');
    slot.active = !slot.active;
    return this.slotRepo.save(slot);
  }

  async getMyAppointments(partnerId: number) {
    const providerIds = await this.resolveProviderIds(partnerId);
    const rows = await this.appointmentRepo
      .createQueryBuilder('app')
      .leftJoin(Vehicle, 'v', 'v.id = app.vehicle_id')
      .leftJoin(Driver, 'd', 'd.id = app.driver_id')
      .leftJoin(TosSlot, 's', 's.id = app.slot_id')
      .where('v.provider_id IN (:...providerIds) OR d.provider_id IN (:...providerIds)', { providerIds })
      .select([
        'app.id AS id',
        'app.qr_token AS qr_token',
        'app.status AS status',
        's.slot_date AS slot_date',
        's.start_time AS slot_time',
        'v.plate_number AS vehicle_plate',
        'd.full_name AS driver_name',
      ])
      .orderBy('app.created_at', 'DESC')
      .getRawMany();

    return rows.map((r) => ({
      id: Number(r.id),
      qrToken: r.qr_token,
      status: r.status,
      slot: { date: r.slot_date, time: r.slot_time },
      vehicle: { plateNumber: r.vehicle_plate },
      driver: { fullName: r.driver_name },
    }));
  }

  async bookAppointment(providerId: number, dto: BookAppointmentDto) {
    const providerIds = await this.resolveProviderIds(providerId);
    const slotId = parseInt(dto.slotId, 10);
    const vehicleId = parseInt(dto.vehicleId, 10);
    const driverId = parseInt(dto.driverId, 10);
    const operationId = parseInt(dto.operationId, 10);

    const slot = await this.slotRepo.findOne({ where: { id: slotId } });
    if (!slot) throw new NotFoundException('Cupo no encontrado');
    if (slot.bookedCount >= slot.totalCapacity) throw new BadRequestException('El cupo está lleno');

    const vehicle = await this.vehicleRepo.findOne({ where: { id: vehicleId, providerId: In(providerIds), active: true } });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado');
    const driver = await this.driverRepo.findOne({ where: { id: driverId, providerId: In(providerIds), active: true } });
    if (!driver) throw new NotFoundException('Chofer no encontrado');

    const app = this.appointmentRepo.create({
      slotId,
      vehicleId,
      driverId,
      importOperationId: dto.operationType === 'import' ? operationId : null,
      exportOperationId: dto.operationType === 'export' ? operationId : null,
      status: 'scheduled',
      notes: dto.notes ?? null,
    });
    const saved = await this.appointmentRepo.save(app);

    slot.bookedCount += 1;
    await this.slotRepo.save(slot);

    return saved;
  }

  async scanGate(operatorId: number, dto: RegisterGateDto) {
    if (!dto.uuid) throw new BadRequestException('QR inválido');

    const appointment = await this.appointmentRepo.findOne({ where: { qrToken: dto.uuid } });
    if (!appointment) return { success: false, message: 'Cita no encontrada o QR inválido' };

    let nextEvent: string;
    let nextStatus: string;

    if (appointment.status === 'scheduled') {
      nextEvent = 'gate_in';
      nextStatus = 'arrived';
    } else if (appointment.status === 'arrived') {
      nextEvent = 'gate_out';
      nextStatus = 'completed';
    } else {
      return { success: false, message: `La cita ya está en estado: ${appointment.status}` };
    }

    const gateEvent = this.gateRepo.create({
      appointmentId: appointment.id,
      operatorId,
      eventType: nextEvent,
    });
    await this.gateRepo.save(gateEvent);

    appointment.status = nextStatus;
    await this.appointmentRepo.save(appointment);

    return { success: true, eventType: nextEvent, message: 'Acceso autorizado' };
  }
}
