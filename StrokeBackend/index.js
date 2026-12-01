import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import librosRoutes from './src/routes/libros.routes.js';
import perfilesRoutes from './src/routes/perfiles.routes.js';
import bibliotecaRoutes from './src/routes/biblioteca.routes.js';
import { errorHandler } from './src/middlewares/error.middleware.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/libros', librosRoutes);
app.use('/api/perfil', perfilesRoutes);
app.use('/api/biblioteca', bibliotecaRoutes);
app.use(errorHandler);

if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Backend corriendo en http://localhost:${port}`));
}

export default app;