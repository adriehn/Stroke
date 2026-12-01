export function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.code === '23505') {
    return res.status(409).json({ error: 'El registro ya existe en tu biblioteca' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referencia inválida (perfil o libro inexistente)' });
  }

  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Error interno del servidor' });
}