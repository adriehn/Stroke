import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { agregarLibroSchema, editarLibroUsuarioSchema } from '../schemas/biblioteca.schema.js';
import { crearNotaSchema, editarNotaSchema } from '../schemas/notas.schema.js';
import {
  getBiblioteca,
  postBiblioteca,
  patchBiblioteca,
  deleteBiblioteca
} from '../controllers/biblioteca.controller.js';
import {
  getNotasLibro,
  postNotaLibro,
  patchNotaLibro,
  deleteNotaLibro
} from '../controllers/notas.controller.js';

const router = Router();
router.use(requireAuth);

// Biblioteca
router.get('/', getBiblioteca);
router.post('/', validate(agregarLibroSchema), postBiblioteca);
router.patch('/:id', validate(editarLibroUsuarioSchema), patchBiblioteca);
router.delete('/:id', deleteBiblioteca);

// Notas por capítulo de un libro de la biblioteca
router.get('/:id/notas', getNotasLibro);
router.post('/:id/notas', validate(crearNotaSchema), postNotaLibro);
router.patch('/:id/notas/:notaId', validate(editarNotaSchema), patchNotaLibro);
router.delete('/:id/notas/:notaId', deleteNotaLibro);

export default router;