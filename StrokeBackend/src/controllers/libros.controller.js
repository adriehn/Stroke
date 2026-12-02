import { pool } from '../config/db.js';
import {
  buscarEnGoogleBooks,
  buscarPortadaAlternativa,
  buscarSinopsisEspanol,
  obtenerSugerenciasGoogleBooks
} from '../services/googleBooks.service.js';
import { enriquecerConBiblioteca } from '../services/biblioteca.service.js';

export async function buscarLibros(req, res) {
  const q = req.query.q?.trim();
  if (!q || q.length < 2) {
    return res.status(400).json({ error: 'Ingresá al menos 2 caracteres para buscar' });
  }

  const resultados = await buscarEnGoogleBooks(q, Number(req.query.limit) || 10);
  const enriquecidos = await enriquecerConBiblioteca(req.user?.id, resultados);
  res.json(enriquecidos);
}

export async function sugerirLibros(req, res) {
  let generosFavoritos = [];

  if (req.user?.id) {
    const { rows } = await pool.query(
      'SELECT categorias_favoritas FROM perfiles WHERE id = $1',
      [req.user.id]
    );
    generosFavoritos = rows[0]?.categorias_favoritas ?? [];
  }

  const limite = Math.min(Number(req.query.limit) || 12, 20);
  const sugerencias = await obtenerSugerenciasGoogleBooks(generosFavoritos, limite);
  const enriquecidas = await enriquecerConBiblioteca(req.user?.id, sugerencias);

  res.json({
    generos_usados: generosFavoritos,
    libros: enriquecidas
  });
}

export async function obtenerPortada(req, res) {
  const titulo = req.query.titulo?.trim();
  if (!titulo) {
    return res.status(400).json({ error: 'Falta el título' });
  }
  const autor = req.query.autor?.trim() ?? '';
  const url_portada = await buscarPortadaAlternativa(titulo, autor);
  res.json({ url_portada });
}

export async function obtenerSinopsis(req, res) {
  const titulo = req.query.titulo?.trim();
  if (!titulo) {
    return res.status(400).json({ error: 'Falta el título' });
  }
  const autor = req.query.autor?.trim() ?? '';
  const sinopsis = await buscarSinopsisEspanol(titulo, autor);
  res.json({ sinopsis });
}