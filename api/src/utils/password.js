/**
 * Laravel-compatible bcrypt.
 * - Verifies existing "$2y$" hashes (bcryptjs accepts $2a$, $2b$ and $2y$).
 * - New hashes are rewritten to the "$2y$" prefix: $2b$ and $2y$ are the same algorithm,
 *   and Laravel's Hash::check() (with bcrypt "verify" enabled) only accepts "$2y$".
 */
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';

export async function hashPassword(plain) {
  const hash = await bcrypt.hash(plain, config.auth.bcryptRounds);
  return hash.replace(/^\$2[ab]\$/, '$2y$');
}

export async function verifyPassword(plain, hash) {
  if (!plain || !hash || !/^\$2[aby]\$\d{2}\$/.test(hash)) return false;
  return bcrypt.compare(plain, hash);
}
