import * as bibliotecaService from '../services/biblioteca.service.js';

export async function getBiblioteca(req, res) {
  const libros = await bibliotecaService.listarBiblioteca(req.user.id, req.query.estado);
  res.json(libros);
}

export async function postBiblioteca(req, res) {
  const creado = await bibliotecaService.agregarABiblioteca(req.user.id, req.body);
  res.status(201).json(creado);
}

export async function patchBiblioteca(req, res) {
  const actualizado = await bibliotecaService.editarLibroUsuario(req.user.id, req.params.id, req.body);
  if (!actualizado) return res.status(404).json({ error: 'Libro no encontrado en tu biblioteca' });
  res.json(actualizado);
}

export async function deleteBiblioteca(req, res) {
  const eliminado = await bibliotecaService.eliminarLibroUsuario(req.user.id, req.params.id);
  if (!eliminado) return res.status(404).json({ error: 'Libro no encontrado' });
  res.status(204).send();
}