import { pool } from '../config/db.js';

export async function listarNotasDeLibro(userId, libroUsuarioId) {
  const { rows } = await pool.query(
    `SELECT nc.*
     FROM notas_capitulo nc
     JOIN libros_usuario lu ON lu.id = nc.libro_usuario_id
     WHERE nc.libro_usuario_id = $1 AND lu.usuario_id = $2
     ORDER BY nc.numero_capitulo ASC NULLS LAST, nc.creado_en ASC`,
    [libroUsuarioId, userId]
  );
  return rows;
}

export async function crearNotaCapitulo(userId, libroUsuarioId, data) {
  // Verifica pertenencia antes de insertar
  const { rowCount } = await pool.query(
    'SELECT 1 FROM libros_usuario WHERE id = $1 AND usuario_id = $2',
    [libroUsuarioId, userId]
  );
  if (!rowCount) return null;

  const { rows } = await pool.query(
    `INSERT INTO notas_capitulo (libro_usuario_id, numero_capitulo, titulo_capitulo, pagina, contenido, cita_textual)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      libroUsuarioId,
      data.numero_capitulo ?? null,
      data.titulo_capitulo ?? null,
      data.pagina ?? null,
      data.contenido,
      data.cita_textual ?? null
    ]
  );
  return rows[0];
}

export async function editarNotaCapitulo(userId, libroUsuarioId, notaId, cambios) {
  const campos = [];
  const valores = [notaId, libroUsuarioId, userId];

  for (const [key, value] of Object.entries(cambios)) {
    if (value !== undefined) {
      valores.push(value);
      campos.push(`${key} = $${valores.length}`);
    }
  }
  if (!campos.length) return null;

  const { rows } = await pool.query(
    `UPDATE notas_capitulo nc
     SET ${campos.join(', ')}, actualizado_en = NOW()
     FROM libros_usuario lu
     WHERE nc.id = $1
       AND nc.libro_usuario_id = $2
       AND lu.id = nc.libro_usuario_id
       AND lu.usuario_id = $3
     RETURNING nc.*`,
    valores
  );
  return rows[0] ?? null;
}

export async function eliminarNotaCapitulo(userId, libroUsuarioId, notaId) {
  const { rowCount } = await pool.query(
    `DELETE FROM notas_capitulo nc
     USING libros_usuario lu
     WHERE nc.id = $1
       AND nc.libro_usuario_id = $2
       AND lu.id = nc.libro_usuario_id
       AND lu.usuario_id = $3`,
    [notaId, libroUsuarioId, userId]
  );
  return rowCount > 0;
}