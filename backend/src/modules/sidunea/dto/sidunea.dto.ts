import { z } from 'zod';

export const registerReferenceSchema = z.object({
  operationId: z.string(),
  operationType: z.enum(['import', 'export']),
  referenceType: z.enum(['manifest', 'bl', 'dva', 'dua', 'channel', 'assessment', 'payment', 'release', 'exit_pass', 'closure']),
  referenceNumber: z.string().optional(),
  payload: z.record(z.any()).default({}),
});
export type RegisterReferenceDto = z.infer<typeof registerReferenceSchema>;
