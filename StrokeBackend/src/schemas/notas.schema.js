import { z } from 'zod';

export const crearNotaSchema = z.object({
  numero_capitulo: z.number().int().min(0).nullable().optional(),
  titulo_capitulo: z.string().trim().max(150).nullable().optional(),
  pagina: z.number().int().positive().nullable().optional(),
  contenido: z.string().trim().min(1).max(5000),
  cita_textual: z.string().trim().max(1000).nullable().optional()
});

export const editarNotaSchema = crearNotaSchema.partial();