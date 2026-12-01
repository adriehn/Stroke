import * as notasService from '../services/notas.service.js';

export async function getNotasLibro(req, res) {
  const notas = await notasService.listarNotasDeLibro(req.user.id, req.params.id);
  res.json(notas);
}

export async function postNotaLibro(req, res) {
  const creada = await notasService.crearNotaCapitulo(req.user.id, req.params.id, req.body);
  if (!creada) return res.status(404).json({ error: 'Libro no encontrado en tu biblioteca' });
  res.status(201).json(creada);
}

export async function patchNotaLibro(req, res) {
  const editada = await notasService.editarNotaCapitulo(
    req.user.id,
    req.params.id,
    req.params.notaId,
    req.body
  );
  if (!editada) return res.status(404).json({ error: 'Nota no encontrada' });
  res.json(editada);
}

export async function deleteNotaLibro(req, res) {
  const eliminada = await notasService.eliminarNotaCapitulo(
    req.user.id,
    req.params.id,
    req.params.notaId
  );
  if (!eliminada) return res.status(404).json({ error: 'Nota no encontrada' });
  res.status(204).send();
}