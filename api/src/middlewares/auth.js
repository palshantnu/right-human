/**
 * Bearer token authentication.
 *  - "xxx.yyy.zzz"  → JWT issued by this API
 *  - "id|plaintext" → legacy Laravel Sanctum token (when ENABLE_SANCTUM_TOKENS=true)
 * Sets req.user (User model) and req.auth = { type: 'jwt' | 'sanctum', tokenId? }.
 */
import { config } from '../config/env.js';
import { findUserById } from '../services/auth.service.js';
import { looksLikeJwt, verifyAccessToken, verifySanctumToken } from '../services/token.service.js';
import { unauthenticated } from '../utils/AppError.js';

function extractBearerToken(req) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

async function resolve(token) {
  if (looksLikeJwt(token)) {
    const userId = verifyAccessToken(token);
    return userId ? { userId, auth: { type: 'jwt' } } : null;
  }
  if (config.auth.sanctumEnabled) {
    const result = await verifySanctumToken(token);
    return result ? { userId: result.userId, auth: { type: 'sanctum', tokenId: result.tokenId } } : null;
  }
  return null;
}

export async function authenticate(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) throw unauthenticated();

  const resolved = await resolve(token);
  if (!resolved) throw unauthenticated();

  const user = await findUserById(resolved.userId);
  if (!user) throw unauthenticated();

  req.user = user;
  req.auth = resolved.auth;
  next();
}
