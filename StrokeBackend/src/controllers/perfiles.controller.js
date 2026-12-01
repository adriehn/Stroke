import { obtenerOCrearPerfil, actualizarPerfil } from '../services/perfiles.service.js';

export async function getMiPerfil(req, res) {
  const perfil = await obtenerOCrearPerfil(req.user);
  res.json(perfil);
}

export async function putMiPerfil(req, res) {
  const perfil = await actualizarPerfil(req.user.id, req.body);
  res.json(perfil);
}