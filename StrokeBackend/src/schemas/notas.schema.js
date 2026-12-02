import { z } from 'zod';

const notaBaseSchema = z.object({
  numero_capitulo: z.number().int().min(0).nullable().optional(),
  titulo_capitulo: z.string().trim().max(150).nullable().optional(),
  pagina: z.number().int().positive().nullable().optional(),
  contenido: z.string().trim().max(20000),
  cita_textual: z.string().trim().max(1000).nullable().optional()
});

export const crearNotaSchema = notaBaseSchema.extend({
  contenido: z.string().trim().max(20000).default('')
});

export const editarNotaSchema = notaBaseSchema.partial();