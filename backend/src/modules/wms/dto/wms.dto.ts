import { z } from 'zod';

export const createLocationSchema = z.object({
  zoneId: z.string(),
  code: z.string().min(2),
  name: z.string().min(3),
  locationType: z.enum(['block', 'rack', 'level', 'position', 'floor']),
});
export type CreateLocationDto = z.infer<typeof createLocationSchema>;

export const registerReceptionSchema = z.object({
  appointmentId: z.string().optional(),
  importOperationId: z.string(),
  grossWeightKg: z.number().positive(),
  tareWeightKg: z.number().positive(),
  declaredWeightKg: z.number().positive().optional(),
  items: z.array(z.object({
    itemType: z.enum(['container', 'pallet', 'loose']),
    itemReference: z.string(),
    quantity: z.number().int().positive(),
  })).min(1),
});
export type RegisterReceptionDto = z.infer<typeof registerReceptionSchema>;

export const relocateInventorySchema = z.object({
  inventoryId: z.string(),
  toLocationId: z.string(),
  reason: z.string().optional(),
});
export type RelocateInventoryDto = z.infer<typeof relocateInventorySchema>;

export const dispatchInventorySchema = z.object({
  inventoryIds: z.array(z.string()).min(1),
  exportOperationId: z.string().optional(),
  reason: z.string().min(3),
  vehicleId: z.string().optional(),
  driverId: z.string().optional(),
});
export type DispatchInventoryDto = z.infer<typeof dispatchInventorySchema>;
