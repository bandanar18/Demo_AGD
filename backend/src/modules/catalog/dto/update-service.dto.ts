import { z } from 'zod';
import { createServiceSchema } from './create-service.dto';

// Para update, todos los campos principales son opcionales
export const updateServiceSchema = createServiceSchema.partial().omit({ providerId: true });

export type UpdateServiceDto = z.infer<typeof updateServiceSchema>;
