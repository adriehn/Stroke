export function errorHandler(err, req, res, next) {
    console.error(err);

    if (err.code === '23505') {
        return res.status(409).json({ error: 'El registro ya existe en tu biblioteca' });
    }
    if (err.code === '23503') {
        return res.status(400).json({ error: 'Referencia inválida (perfil o libro inexistente)' });
    }
    if (err.code === '23514') {
        return res.status(400).json({ error: 'La fecha de finalización no puede ser anterior a la de inicio' });
    }
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Error interno del servidor' });
}