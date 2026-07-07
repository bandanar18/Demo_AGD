import { z } from 'zod';

export const evaluateOperationSchema = z.object({
  operationId: z.string(),
});
export type EvaluateOperationDto = z.infer<typeof evaluateOperationSchema>;

export const resolveAlertSchema = z.object({
  notes: z.string().min(5),
  action: z.enum(['resolved', 'ignored']),
});
export type ResolveAlertDto = z.infer<typeof resolveAlertSchema>;
