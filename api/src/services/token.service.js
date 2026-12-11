/**
 * Access tokens.
 *  - JWT: issued by this API for web, admin and new mobile app versions.
 *  - Sanctum: tokens previously issued by Laravel ("<id>|<plaintext>"), verified against
 *    personal_access_tokens so already-logged-in mobile users keep working.
 */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { QueryTypes } from 'sequelize';
import { config } from '../config/env.js';
import { sequelize, PersonalAccessToken } from '../models/index.js';
import { logger } from '../utils/logger.js';

const JWT_ALGORITHM = 'HS256';

export function signAccessToken(user, { expiresIn = config.auth.jwtExpiresIn } = {}) {
  const token = jwt.sign({ sub: String(user.id), typ: 'access' }, config.auth.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    expiresIn,
  });
  const { exp } = jwt.decode(token);
  return { token, expiresIn: exp - Math.floor(Date.now() / 1000) };
}

/** Returns the user id, or null if the token is invalid/expired. */
export function verifyAccessToken(token) {
  try {
    const payload = jwt.verify(token, config.auth.jwtSecret, { algorithms: [JWT_ALGORITHM] });
    if (payload.typ !== 'access' || !payload.sub) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export function looksLikeJwt(token) {
  return token.split('.').length === 3;
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Mirrors Laravel\Sanctum\PersonalAccessToken::findToken() + Guard::isValidAccessToken().
 * Returns { tokenId, userId } or null.
 */
export async function verifySanctumToken(rawToken) {
  if (!config.auth.sanctumEnabled || !rawToken) return null;

  let row;
  if (rawToken.includes('|')) {
    const [id, plain] = rawToken.split('|', 2);
    if (!/^\d+$/.test(id) || !plain) return null;
    row = await findTokenRow('id = ?', id);
    if (!row || !safeEqual(row.token, sha256(plain))) return null;
  } else {
    row = await findTokenRow('token = ?', sha256(rawToken));
    if (!row) return null;
  }

  if (!config.auth.sanctumTokenableTypes.includes(row.tokenable_type)) return null;

  const now = Date.now();
  if (row.expires_at && new Date(row.expires_at).getTime() <= now) return null;
  if (config.auth.sanctumExpirationMinutes > 0) {
    const created = new Date(row.created_at).getTime();
    if (created + config.auth.sanctumExpirationMinutes * 60_000 <= now) return null;
  }

  // Like Sanctum, record usage. Fire-and-forget: never block the request on it.
  PersonalAccessToken.update({ last_used_at: new Date() }, { where: { id: row.id } }).catch((err) =>
    logger.warn(`Could not update Sanctum last_used_at: ${err.message}`),
  );

  return { tokenId: row.id, userId: row.tokenable_id };
}

export async function revokeSanctumToken(tokenId) {
  await PersonalAccessToken.destroy({ where: { id: tokenId } });
}

// SELECT * so the optional `expires_at` column is read when it exists.
async function findTokenRow(where, value) {
  const rows = await sequelize.query(`SELECT * FROM personal_access_tokens WHERE ${where} LIMIT 1`, {
    replacements: [value],
    type: QueryTypes.SELECT,
  });
  return rows[0] ?? null;
}
