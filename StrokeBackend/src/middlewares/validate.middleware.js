export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return res.status(400).json({
      error: 'Datos inválidos',
      detalles: result.error.issues.map(i => ({ campo: i.path.join('.'), mensaje: i.message }))
    });
  }
  req[source] = result.data;
  next();
};