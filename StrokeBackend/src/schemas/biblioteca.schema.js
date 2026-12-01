import { z } from 'zod';

const estadoEnum = z.enum(['quiero_leer', 'leyendo', 'leido']);
const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD').nullable().optional();

export const agregarLibroSchema = z.object({
    google_book_id: z.string().min(1),
    titulo: z.string().min(1),
    autores: z.array(z.string()).default([]),
    url_portada: z.string().url().nullable().optional(),
    cantidad_paginas: z.number().int().positive().nullable().optional(),
    categorias: z.array(z.string()).default([]),
    estado: estadoEnum.default('leido'),
    puntaje: z.number().int().min(0).max(100).nullable().optional(),
    resena: z.string().trim().max(5000).nullable().optional(),
    es_publica: z.boolean().default(false),
    fecha_inicio: fechaSchema,
    fecha_fin: fechaSchema
});

export const editarLibroUsuarioSchema = z.object({
    estado: estadoEnum.optional(),
    puntaje: z.number().int().min(0).max(100).nullable().optional(),
    resena: z.string().trim().max(5000).nullable().optional(),
    es_publica: z.boolean().optional(),
    fecha_inicio: fechaSchema,
    fecha_fin: fechaSchema
});