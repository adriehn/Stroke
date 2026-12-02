import { Router } from 'express';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import {
  buscarLibros,
  obtenerPortada,
  obtenerSinopsis,
  sugerirLibros
} from '../controllers/libros.controller.js';

const router = Router();

router.get('/buscar', optionalAuth, buscarLibros);
router.get('/sugerencias', optionalAuth, sugerirLibros);
router.get('/portada', obtenerPortada);
router.get('/sinopsis', obtenerSinopsis);

export default router;