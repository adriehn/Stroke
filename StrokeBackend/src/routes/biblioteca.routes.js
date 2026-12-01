import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { agregarLibroSchema, editarLibroUsuarioSchema } from '../schemas/biblioteca.schema.js';
import { getBiblioteca, postBiblioteca, patchBiblioteca, deleteBiblioteca } from '../controllers/biblioteca.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', getBiblioteca);
router.post('/', validate(agregarLibroSchema), postBiblioteca);
router.patch('/:id', validate(editarLibroUsuarioSchema), patchBiblioteca);
router.delete('/:id', deleteBiblioteca);

export default router;