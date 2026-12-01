const GENEROS_DEFAULT = [
  'Fantasía',
  'Ficción',
  'Suspenso',
  'Terror',
  'Romance',
  'Ciencia ficción',
  'Novela histórica'
];

function mapearVolumen(item) {
  const info = item.volumeInfo ?? {};
  const portada = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;

  return {
    google_book_id: item.id,
    titulo: info.title ?? 'Sin título',
    autores: info.authors ?? ['Autor desconocido'],
    url_portada: portada ? portada.replace(/^http:\/\//, 'https://') : null,
    cantidad_paginas: info.pageCount ?? null,
    categorias: info.categories ?? [],
    sinopsis: info.description ?? null
  };
}

function mezclarArray(items) {
  const copia = [...items];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

async function consultarGoogleBooks(paramsObj) {
  const params = new URLSearchParams({
    langRestrict: 'es',
    printType: 'books',
    key: process.env.GOOGLE_BOOKS_API_KEY,
    ...paramsObj
  });

  const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`);
  if (!res.ok) {
    const error = new Error('Error al consultar Google Books');
    error.status = 502;
    throw error;
  }

  const data = await res.json();
  return (data.items ?? []).map(mapearVolumen);
}

export async function buscarEnGoogleBooks(query, maxResults = 10) {
  return consultarGoogleBooks({
    q: query,
    maxResults: String(Math.min(maxResults, 20))
  });
}

export async function obtenerSugerenciasGoogleBooks(generosUsuario = [], limite = 12) {
  const poolGeneros = generosUsuario.length > 0 ? generosUsuario : GENEROS_DEFAULT;
  const elegidos = mezclarArray(poolGeneros).slice(0, 2);

  const lotes = await Promise.all(
    elegidos.map(async genero => {
      const startIndex = Math.floor(Math.random() * 25);
      let libros = await consultarGoogleBooks({
        q: `subject:${genero}`,
        startIndex: String(startIndex),
        maxResults: '12'
      });

      // Fallback si ese offset aleatorio vino vacío para ese género
      if (libros.length === 0) {
        libros = await consultarGoogleBooks({
          q: genero,
          startIndex: '0',
          maxResults: '12'
        });
      }
      return libros;
    })
  );

  // Deduplicar por google_book_id, priorizar libros con portada y mezclar
  const unicos = new Map();
  for (const libro of lotes.flat()) {
    if (!unicos.has(libro.google_book_id)) {
      unicos.set(libro.google_book_id, libro);
    }
  }

  const conPortada = [...unicos.values()].filter(l => l.url_portada);
  const sinPortada = [...unicos.values()].filter(l => !l.url_portada);

  return mezclarArray([...conPortada, ...sinPortada]).slice(0, limite);
}