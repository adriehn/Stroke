import { z } from 'zod';

export const actualizarPerfilSchema = z.object({
  nombre_completo: z.string().trim().min(2).max(100),
  fecha_nacimiento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD')
    .nullable()
    .optional(),
  categorias_favoritas: z.array(z.string().trim().min(1)).max(15).default([]),
  tema_visual: z.string().trim().min(1).max(50).optional()
});