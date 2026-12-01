import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { actualizarPerfilSchema } from '../schemas/perfiles.schema.js';
import { getMiPerfil, putMiPerfil } from '../controllers/perfiles.controller.js';

const router = Router();
router.get('/', requireAuth, getMiPerfil);
router.put('/', requireAuth, validate(actualizarPerfilSchema), putMiPerfil);
export default router;