import { Op } from 'sequelize';
import { config } from '../config/env.js';
import { User } from '../models/index.js';
import { verifyPassword } from '../utils/password.js';
import { ValidationError } from '../utils/AppError.js';
import { signAccessToken, revokeSanctumToken } from './token.service.js';

/**
 * Login with email OR phone + password. Returns { user, token, expiresIn }.
 * Wrong credentials respond like Laravel's failed auth: 422 on the identifier field.
 */
export async function login({ email, phone, password }) {
  const where = [];
  if (email) where.push({ email });
  if (phone && config.users.phoneColumn) where.push({ [config.users.phoneColumn]: phone });

  const user = where.length
    ? await User.scope('withPassword').findOne({ where: { [Op.or]: where, deleted_at: null }, order: [['id', 'ASC']] })
    : null;

  const valid = user ? await verifyPassword(password, user.password) : false;
  if (!valid) {
    const field = email ? 'email' : 'phone';
    throw new ValidationError({ [field]: ['These credentials do not match our records.'] });
  }

  const { token, expiresIn } = signAccessToken(user);
  return { user, token, expiresIn };
}

/** JWTs are stateless (the client discards them); Sanctum tokens are deleted like Laravel did. */
export async function logout(auth) {
  if (auth?.type === 'sanctum' && auth.tokenId) {
    await revokeSanctumToken(auth.tokenId);
  }
}

/** Soft-deleted users (Laravel SoftDeletes) cannot authenticate. */
export function findUserById(id) {
  return User.findOne({ where: { id, deleted_at: null } });
}
