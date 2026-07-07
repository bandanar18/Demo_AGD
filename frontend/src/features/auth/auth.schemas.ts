import { z } from 'zod';

export const loginSchema = z.object({
  login: z.string().email('Email inválido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

export const registerSchema = z.object({
  login: z.string().email('Email inválido'),
  password: z.string().min(12, 'Mínimo 12 caracteres'),
  name: z.string().min(2, 'Nombre requerido'),
  vat: z.string().optional(),
  phone: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
