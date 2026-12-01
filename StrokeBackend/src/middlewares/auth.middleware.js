import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));

async function extraerUsuario(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7);
  const { payload } = await jwtVerify(token, JWKS);
  return {
    id: payload.sub,
    email: payload.email ?? '',
    nombre: payload.name ?? ''
  };
}

export async function requireAuth(req, res, next) {
  try {
    const user = await extraerUsuario(req);
    if (!user) return res.status(401).json({ error: 'Token no proporcionado' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    req.user = await extraerUsuario(req);
  } catch {
    req.user = null;
  }
  next();
}