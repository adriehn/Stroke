import { pool } from '../config/db.js';

function mapearPerfil(row) {
    if (!row) return null;
    const fecha = row.fecha_nacimiento;
    return {
        ...row,
        fecha_nacimiento: fecha
            ? fecha instanceof Date
                ? fecha.toISOString().slice(0, 10)
                : String(fecha).slice(0, 10)
            : null
    };
}

export async function obtenerOCrearPerfil(user) {
    const { rows } = await pool.query('SELECT * FROM perfiles WHERE id = $1', [user.id]);
    if (rows[0]) return mapearPerfil(rows[0]);

    const creado = await pool.query(
        `INSERT INTO perfiles (id, nombre_completo)
     VALUES ($1, $2)
     ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
     RETURNING *`,
        [user.id, user.name || 'Lector']
    );

    return mapearPerfil(creado.rows[0]);
}

export async function actualizarPerfil(
    userId,
    { nombre_completo, fecha_nacimiento, categorias_favoritas, tema_visual }
) {
    const { rows } = await pool.query(
        `UPDATE perfiles
     SET nombre_completo = $2,
         fecha_nacimiento = $3,
         categorias_favoritas = $4,
         tema_visual = COALESCE($5, tema_visual),
         actualizado_en = NOW()
     WHERE id = $1
     RETURNING *`,
        [
            userId,
            nombre_completo,
            fecha_nacimiento || null,
            categorias_favoritas,
            tema_visual ?? null
        ]
    );

    return mapearPerfil(rows[0]);
}