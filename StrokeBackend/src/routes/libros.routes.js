import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { buscarLibros } from '../controllers/libros.controller.js';

const router = Router();
router.get('/buscar', requireAuth, buscarLibros);
export default router;