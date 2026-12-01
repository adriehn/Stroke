export async function buscarEnGoogleBooks(query, maxResults = 10) {
  const params = new URLSearchParams({
    q: query,
    langRestrict: 'es',
    printType: 'books',
    maxResults: String(Math.min(maxResults, 20)),
    key: process.env.GOOGLE_BOOKS_API_KEY
  });

  const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`);
  if (!res.ok) {
    const error = new Error('Error al consultar Google Books');
    error.status = 502;
    throw error;
  }

  const data = await res.json();
  if (!data.items) return [];

  return data.items.map(item => {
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
  });
}