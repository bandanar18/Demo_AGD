import { z } from 'zod';

export const registerSchema = z.object({
  login: z.string().email('Login debe ser un email válido').max(255),
  password: z
    .string()
    .min(12, 'Contraseña debe tener al menos 12 caracteres')
    .max(128, 'Contraseña demasiado larga'),
  name: z.string().min(2).max(255),
  vat: z.string().max(64).optional(),
  phone: z.string().max(64).optional(),
  language_code: z.string().max(16).optional(),
  timezone: z.string().max(64).optional(),
});

export const loginSchema = z.object({
  login: z.string().min(1).max(255),
  password: z.string().min(1).max(128),
});

export const refreshSchema = z.object({
  refresh_token: z.string().min(10),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type RefreshDto = z.infer<typeof refreshSchema>;
