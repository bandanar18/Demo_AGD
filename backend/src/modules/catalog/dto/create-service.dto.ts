import { z } from 'zod';

export const createServiceRateSchema = z.object({
  uomId: z.string().optional(),
  currencyCode: z.string().length(3).default('USD'),
  price: z.number().min(0),
  minQuantity: z.number().min(0).default(0),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  rateConditions: z.record(z.any()).default({}),
});

export const createServiceRequirementSchema = z.object({
  requirementType: z.enum(['document', 'data', 'permit', 'equipment', 'condition']).default('document'),
  code: z.string().max(64).optional(),
  name: z.string().min(2).max(255),
  description: z.string().optional(),
  mandatory: z.boolean().default(true),
});

export const createServiceDocInputSchema = z.object({
  typeKey: z.string().max(64),
  label: z.string().min(1).max(255),
  required: z.boolean().default(true),
});

export const createServiceDocStatusSchema = z.object({
  statusKey: z.string().max(64),
  label: z.string().min(1).max(255),
  color: z.string().max(32).default('gray'),
  isFinal: z.boolean().default(false),
});

export const createServiceDeliverableSchema = z.object({
  label: z.string().min(1).max(255),
  description: z.string().optional(),
});

const paymentPolicySchema = z.object({
  type: z.enum(['full_upfront', 'half_start_half_end', 'thirty_thirty_forty']),
  schedule: z.array(z.object({
    trigger: z.enum(['start', 'second_status', 'final_status']),
    percent: z.number().min(0).max(100),
  })).min(1),
}).refine((policy) => policy.schedule.reduce((sum, item) => sum + item.percent, 0) === 100, {
  message: 'La política de pago debe sumar 100%.',
  path: ['schedule'],
});

export const createServiceSchema = z.object({
  providerId: z.string().min(1, 'El proveedor es requerido'),
  categoryId: z.string().min(1, 'La categoría es requerida'),
  name: z.string().min(3).max(255),
  slug: z.string().min(3).max(255),
  description: z.string().optional(),
  serviceScope: z.record(z.any()).default({}),
  paymentPolicy: paymentPolicySchema.optional(),
  slaMinutes: z.number().min(0).optional(),
  requiresSiduneaReference: z.boolean().default(false),
  requiresDocuments: z.boolean().default(false),
  published: z.boolean().default(false),
  images: z.array(z.string().max(512)).max(8).default([]),
  rates: z.array(createServiceRateSchema).optional(),
  requirements: z.array(createServiceRequirementSchema).optional(),
  docInputs: z.array(createServiceDocInputSchema).optional(),
  docStatuses: z.array(createServiceDocStatusSchema).optional(),
  deliverables: z.array(createServiceDeliverableSchema).optional(),
});

export type CreateServiceDto = z.infer<typeof createServiceSchema>;
export type CreateServiceRateDto = z.infer<typeof createServiceRateSchema>;
export type CreateServiceRequirementDto = z.infer<typeof createServiceRequirementSchema>;
