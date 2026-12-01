import { buscarEnGoogleBooks } from '../services/googleBooks.service.js';

export async function buscarLibros(req, res) {
  const q = req.query.q?.trim();
  if (!q || q.length < 2) {
    return res.status(400).json({ error: 'Ingresá al menos 2 caracteres para buscar' });
  }
  const resultados = await buscarEnGoogleBooks(q, Number(req.query.limit) || 10);
  res.json(resultados);
}