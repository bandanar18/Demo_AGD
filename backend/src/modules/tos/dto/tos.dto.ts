import { z } from 'zod';

export const createVehicleSchema = z.object({
  plateNumber: z.string().min(5),
  vehicleType: z.enum(['truck', 'chassis', 'van', 'light']),
  brand: z.string().optional(),
});
export type CreateVehicleDto = z.infer<typeof createVehicleSchema>;

export const createDriverSchema = z.object({
  identityDocument: z.string().min(5),
  fullName: z.string().min(3),
  licenseNumber: z.string().optional(),
});
export type CreateDriverDto = z.infer<typeof createDriverSchema>;

export const bookAppointmentSchema = z.object({
  slotId: z.string(),
  operationId: z.string(),
  operationType: z.enum(['import', 'export']),
  vehicleId: z.string(),
  driverId: z.string(),
  notes: z.string().optional(),
});
export type BookAppointmentDto = z.infer<typeof bookAppointmentSchema>;

export const registerGateSchema = z.object({
  uuid: z.string(),
});
export type RegisterGateDto = z.infer<typeof registerGateSchema>;

export const createSlotSchema = z.object({
  slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM'),
  totalCapacity: z.number().int().min(1).max(100),
});
export type CreateSlotDto = z.infer<typeof createSlotSchema>;

export const updateTransportOrderStatusSchema = z.object({
  status: z.enum(['pending', 'assigned', 'in_transit', 'arrived', 'delayed', 'completed']),
  notes: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  speedKph: z.number().optional(),
});
export type UpdateTransportOrderStatusDto = z.infer<typeof updateTransportOrderStatusSchema>;

export const assignTransportOrderSchema = z.object({
  vehicleId: z.number().int().positive(),
  driverId: z.number().int().positive(),
});
export type AssignTransportOrderDto = z.infer<typeof assignTransportOrderSchema>;
