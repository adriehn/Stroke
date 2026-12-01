import { pool } from '../config/db.js';

export async function obtenerOCrearPerfil({ id, email, nombre }) {
  const { rows } = await pool.query(
    `INSERT INTO perfiles (id, email, nombre_completo)
     VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [id, email, nombre || 'Lector']
  );
  return rows[0];
}

export async function actualizarPerfil(userId, { nombre_completo, fecha_nacimiento, categorias_favoritas ,tema_visual}) {
  const { rows } = await pool.query(
    `UPDATE perfiles
     SET nombre_completo = $2,
         fecha_nacimiento = $3,
         categorias_favoritas = $4,
         tema_visual = COALESCE($5, tema_visual),
         actualizado_en = NOW()
     WHERE id = $1
     RETURNING *`,
    [userId, nombre_completo, fecha_nacimiento ?? null, categorias_favoritas]
  );
  return rows[0];
}