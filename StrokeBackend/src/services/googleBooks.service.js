const GENEROS_DEFAULT = [
  'Fantasía',
  'Ficción',
  'Suspenso',
  'Terror',
  'Romance',
  'Ciencia ficción',
  'Novela histórica'
];

const PALABRAS_ES = new Set([
  'el', 'la', 'los', 'las', 'de', 'del', 'que', 'y', 'en', 'un', 'una',
  'por', 'con', 'para', 'su', 'sus', 'como', 'más', 'pero', 'al', 'lo', 'se'
]);

const PALABRAS_EN = new Set([
  'the', 'and', 'of', 'to', 'in', 'is', 'that', 'for', 'with', 'on',
  'as', 'are', 'this', 'from', 'by', 'an', 'his', 'her', 'into', 'who'
]);

const cachePortadas = new Map();
const cacheSinopsis = new Map();
const TTL_CACHE_MS = 6 * 60 * 60 * 1000;

function esTextoEnEspanol(texto) {
  if (!texto) return false;
  const palabras = texto
    .replace(/<[^>]*>/g, ' ')
    .toLowerCase()
    .match(/[a-záéíóúüñ]+/g);

  if (!palabras || palabras.length === 0) return false;

  let puntosEs = 0;
  let puntosEn = 0;

  for (const p of palabras) {
    if (PALABRAS_ES.has(p)) puntosEs++;
    if (PALABRAS_EN.has(p)) puntosEn++;
  }

  return puntosEs >= puntosEn && puntosEs > 0;
}

function extraerPortadaGoogle(info) {
  const links = info.imageLinks;
  const googleUrl =
    links?.extraLarge ||
    links?.large ||
    links?.medium ||
    links?.thumbnail ||
    links?.smallThumbnail ||
    null;

  return googleUrl ? googleUrl.replace(/^http:\/\//, 'https://') : null;
}

function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '');
}

function coincideTitulo(tituloBuscado, tituloEncontrado) {
  const palabras = normalizarTexto(tituloBuscado)
    .split(/\s+/)
    .filter(p => p.length >= 3);
  if (palabras.length === 0) return true;

  const destino = normalizarTexto(tituloEncontrado);
  return palabras.some(p => destino.includes(p));
}

async function probarAppleBooks(titulo, autor) {
  const termino = encodeURIComponent(`${titulo} ${autor}`.trim());
  const res = await fetch(
    `https://itunes.apple.com/search?term=${termino}&country=es&media=ebook&limit=3`,
    { signal: AbortSignal.timeout(1500) }
  );
  if (!res.ok) throw new Error('Apple error');

  const data = await res.json();
  const match = (data.results ?? []).find(
    r => r.artworkUrl100 && coincideTitulo(titulo, r.trackName ?? '')
  );
  if (!match) throw new Error('Sin coincidencia');

  return match.artworkUrl100.replace('100x100bb', '600x600bb');
}

async function probarOpenLibraryBusqueda(titulo, autor) {
  const params = new URLSearchParams({ title: titulo, fields: 'cover_i', limit: '1' });
  if (autor && autor !== 'Autor desconocido') {
    params.set('author', autor);
  }

  const res = await fetch(`https://openlibrary.org/search.json?${params}`, {
    signal: AbortSignal.timeout(1500)
  });
  if (!res.ok) throw new Error('OL error');

  const data = await res.json();
  const coverId = data.docs?.[0]?.cover_i;
  if (!coverId) throw new Error('Sin cover_i');

  return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg?default=false`;
}

export async function buscarPortadaAlternativa(titulo, autor = '') {
  const clave = `${titulo.toLowerCase()}::${autor.toLowerCase()}`;
  const enCache = cachePortadas.get(clave);
  if (enCache && Date.now() < enCache.expira) {
    return enCache.url;
  }

  try {
    const url = await Promise.any([
      probarAppleBooks(titulo, autor),
      probarOpenLibraryBusqueda(titulo, autor)
    ]);
    cachePortadas.set(clave, { url, expira: Date.now() + TTL_CACHE_MS });
    return url;
  } catch {
    cachePortadas.set(clave, { url: null, expira: Date.now() + TTL_CACHE_MS });
    return null;
  }
}

async function probarSinopsisGoogleEspanol(titulo, autor) {
  const qPartes = [`intitle:"${titulo}"`];
  if (autor && autor !== 'Autor desconocido') {
    qPartes.push(`inauthor:"${autor}"`);
  }

  const params = new URLSearchParams({
    q: qPartes.join(' '),
    langRestrict: 'es',
    printType: 'books',
    maxResults: '5',
    key: process.env.GOOGLE_BOOKS_API_KEY
  });

  const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`, {
    signal: AbortSignal.timeout(1800)
  });
  if (!res.ok) throw new Error('Google sinopsis error');

  const data = await res.json();
  for (const item of data.items ?? []) {
    const desc = item.volumeInfo?.description;
    if (desc && esTextoEnEspanol(desc)) {
      return desc;
    }
  }
  throw new Error('Sin sinopsis en español en Google');
}

async function probarSinopsisAppleBooks(titulo, autor) {
  const termino = encodeURIComponent(`${titulo} ${autor}`.trim());
  const res = await fetch(
    `https://itunes.apple.com/search?term=${termino}&country=es&media=ebook&limit=5`,
    { signal: AbortSignal.timeout(1800) }
  );
  if (!res.ok) throw new Error('Apple sinopsis error');

  const data = await res.json();
  for (const r of data.results ?? []) {
    if (
      r.description &&
      coincideTitulo(titulo, r.trackName ?? '') &&
      esTextoEnEspanol(r.description)
    ) {
      return r.description;
    }
  }
  throw new Error('Sin sinopsis en español en Apple');
}

export async function buscarSinopsisEspanol(titulo, autor = '') {
  const clave = `${titulo.toLowerCase()}::${autor.toLowerCase()}`;
  const enCache = cacheSinopsis.get(clave);
  if (enCache && Date.now() < enCache.expira) {
    return enCache.sinopsis;
  }

  try {
    const sinopsis = await Promise.any([
      probarSinopsisGoogleEspanol(titulo, autor),
      probarSinopsisAppleBooks(titulo, autor)
    ]);
    cacheSinopsis.set(clave, { sinopsis, expira: Date.now() + TTL_CACHE_MS });
    return sinopsis;
  } catch {
    cacheSinopsis.set(clave, { sinopsis: null, expira: Date.now() + TTL_CACHE_MS });
    return null;
  }
}

function mapearVolumen(item) {
  const info = item.volumeInfo ?? {};
  return {
    google_book_id: item.id,
    titulo: info.title ?? 'Sin título',
    autores: info.authors ?? ['Autor desconocido'],
    url_portada: extraerPortadaGoogle(info),
    cantidad_paginas: info.pageCount || null,
    categorias: info.categories ?? [],
    sinopsis: info.description ?? null,
    _idioma: info.language ?? null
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
  const items = await consultarGoogleBooks({
    q: query,
    maxResults: String(Math.min(maxResults, 20))
  });

  // Prioriza ediciones marcadas en español arriba de los resultados
  const enEspanol = items.filter(l => l._idioma === 'es');
  const otros = items.filter(l => l._idioma !== 'es');

  return [...enEspanol, ...otros].map(({ _idioma, ...libro }) => libro);
}

export async function obtenerSugerenciasGoogleBooks(generosUsuario = [], limite = 12) {
  const poolGeneros = generosUsuario.length > 0 ? generosUsuario : GENEROS_DEFAULT;
  const elegidos = mezclarArray(poolGeneros).slice(0, 3);

  const lotes = await Promise.all(
    elegidos.map(async genero => {
      const startIndex = Math.floor(Math.random() * 8);
      let libros = await consultarGoogleBooks({
        q: `subject:${genero}`,
        startIndex: String(startIndex),
        maxResults: '20'
      });

      if (libros.length < 6) {
        const extra = await consultarGoogleBooks({
          q: genero,
          startIndex: '0',
          maxResults: '20'
        });
        libros = [...libros, ...extra];
      }
      return libros;
    })
  );

  const unicos = new Map();
  const agregarAlMapa = lista => {
    for (const libro of lista) {
      if (libro._idioma && libro._idioma !== 'es') continue;
      if (!unicos.has(libro.google_book_id)) {
        const { _idioma, ...limpio } = libro;
        unicos.set(libro.google_book_id, limpio);
      }
    }
  };

  agregarAlMapa(lotes.flat());

  if (unicos.size < limite) {
    const respaldo = await consultarGoogleBooks({
      q: elegidos[0] ?? 'Ficción',
      startIndex: '0',
      maxResults: '20'
    });
    agregarAlMapa(respaldo);
  }

  const conPortada = mezclarArray([...unicos.values()].filter(l => l.url_portada));
  const sinPortada = mezclarArray([...unicos.values()].filter(l => !l.url_portada));

  return [...conPortada, ...sinPortada].slice(0, limite);
}