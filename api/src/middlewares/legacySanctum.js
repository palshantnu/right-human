/** auth:sanctum for GET /api/user: only Laravel personal access tokens, 401 like Laravel. */
import { verifySanctumToken } from '../services/token.service.js';
import { first } from '../utils/legacy/db.js';

export async function legacySanctum(req, res, next) {
  const [scheme, token] = String(req.get('authorization') ?? '').split(' ');
  const result = scheme?.toLowerCase() === 'bearer' && token ? await verifySanctumToken(token.trim()) : null;
  const user = result ? await first('select * from `users` where `id` = ? and `users`.`deleted_at` is null', [result.userId]) : null;
  if (!user) return res.status(401).json({ message: 'Unauthenticated.' });
  req.legacyUser = user;
  return next();
}
