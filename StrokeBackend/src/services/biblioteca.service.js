import { pool } from '../config/db.js';

function normalizarFecha(valor) {
  if (!valor) return null;
  if (valor instanceof Date) {
    const anio = valor.getFullYear();
    const mes = String(valor.getMonth() + 1).padStart(2, '0');
    const dia = String(valor.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }
  return String(valor).slice(0, 10);
}

function mapearRegistroBiblioteca(row) {
  if (!row) return null;
  return {
    ...row,
    fecha_inicio: normalizarFecha(row.fecha_inicio),
    fecha_fin: normalizarFecha(row.fecha_fin)
  };
}

export async function listarBiblioteca(userId, estado) {
  const filtros = ['lu.usuario_id = $1'];
  const valores = [userId];

  if (estado) {
    valores.push(estado);
    filtros.push(`lu.estado = $${valores.length}`);
  }

  const { rows } = await pool.query(
    `SELECT lu.id, lu.google_book_id, lu.estado, lu.puntaje, lu.resena,
            lu.es_publica, lu.fecha_inicio, lu.fecha_fin, lu.creado_en, lu.actualizado_en,
            l.titulo, l.autores, l.url_portada, l.cantidad_paginas, l.categorias
     FROM libros_usuario lu
     JOIN libros l ON l.google_book_id = lu.google_book_id
     WHERE ${filtros.join(' AND ')}
     ORDER BY lu.actualizado_en DESC`,
    valores
  );

  return rows.map(mapearRegistroBiblioteca);
}

export async function agregarABiblioteca(userId, data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO libros (google_book_id, titulo, autores, url_portada, cantidad_paginas, categorias)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (google_book_id) DO NOTHING`,
      [
        data.google_book_id,
        data.titulo,
        data.autores,
        data.url_portada ?? null,
        data.cantidad_paginas ?? null,
        data.categorias
      ]
    );

    const { rows } = await client.query(
      `INSERT INTO libros_usuario (usuario_id, google_book_id, estado, puntaje, resena, es_publica, fecha_inicio, fecha_fin)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        userId,
        data.google_book_id,
        data.estado,
        data.puntaje ?? null,
        data.resena ?? null,
        data.es_publica,
        data.fecha_inicio ?? null,
        data.fecha_fin ?? null
      ]
    );

    await client.query('COMMIT');
    return mapearRegistroBiblioteca({
      ...rows[0],
      titulo: data.titulo,
      autores: data.autores,
      url_portada: data.url_portada ?? null
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function editarLibroUsuario(userId, registroId, cambios) {
  const campos = [];
  const valores = [registroId, userId];

  for (const [key, value] of Object.entries(cambios)) {
    if (value !== undefined) {
      valores.push(value);
      campos.push(`${key} = $${valores.length}`);
    }
  }

  if (campos.length === 0) return null;

  const { rows } = await pool.query(
    `UPDATE libros_usuario
     SET ${campos.join(', ')}, actualizado_en = NOW()
     WHERE id = $1 AND usuario_id = $2
     RETURNING *`,
    valores
  );

  return mapearRegistroBiblioteca(rows[0]);
}

export async function eliminarLibroUsuario(userId, registroId) {
  const { rowCount } = await pool.query(
    'DELETE FROM libros_usuario WHERE id = $1 AND usuario_id = $2',
    [registroId, userId]
  );
  return rowCount > 0;
}

export async function enriquecerConBiblioteca(userId, libros) {
  if (!userId || libros.length === 0) {
    return libros.map(l => ({ ...l, registro_usuario: null }));
  }

  const ids = libros.map(l => l.google_book_id);
  const { rows } = await pool.query(
    `SELECT id, google_book_id, estado, puntaje
     FROM libros_usuario
     WHERE usuario_id = $1 AND google_book_id = ANY($2::text[])`,
    [userId, ids]
  );

  const mapa = new Map(
    rows.map(r => [
      r.google_book_id,
      { id: r.id, estado: r.estado, puntaje: r.puntaje }
    ])
  );

  return libros.map(l => ({
    ...l,
    registro_usuario: mapa.get(l.google_book_id) ?? null
  }));
}