/**
 * Single source of truth for configuration. Every value comes from the environment
 * (api/.env locally, real env vars / PM2 in production). Nothing else in the codebase
 * reads process.env directly.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Load api/.env if present. Variables already set in the environment win (PM2, systemd, CI).
try {
  process.loadEnvFile(path.join(apiRoot, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const str = (key, fallback) => {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
};
const int = (key, fallback) => {
  const value = Number.parseInt(str(key, ''), 10);
  return Number.isNaN(value) ? fallback : value;
};
const bool = (key, fallback) => {
  const value = str(key, undefined);
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};
const list = (key, fallback = []) => {
  const value = str(key, undefined);
  if (value === undefined) return fallback;
  return value.split(',').map((v) => v.trim()).filter(Boolean);
};
const trustProxy = () => {
  const value = str('TRUST_PROXY', '1');
  if (value === 'true') return true;
  if (value === 'false') return false;
  return Number.isNaN(Number(value)) ? value : Number(value);
};

const nodeEnv = str('NODE_ENV', 'development');

export const config = Object.freeze({
  rootDir: apiRoot,
  env: nodeEnv,
  isProduction: nodeEnv === 'production',
  port: int('PORT', 5000),
  host: str('HOST', '0.0.0.0'),
  appUrl: str('APP_URL', `http://localhost:${int('PORT', 5000)}`).replace(/\/+$/, ''),
  trustProxy: trustProxy(),

  db: {
    host: str('DB_HOST', '127.0.0.1'),
    port: int('DB_PORT', 3306),
    name: str('DB_NAME', ''),
    user: str('DB_USER', ''),
    pass: str('DB_PASS', ''),
    timezone: str('DB_TIMEZONE', '+00:00'),
    logging: bool('DB_LOGGING', false),
  },

  auth: {
    jwtSecret: str('JWT_SECRET', ''),
    jwtExpiresIn: str('JWT_EXPIRES_IN', '7d'),
    sanctumEnabled: bool('ENABLE_SANCTUM_TOKENS', true),
    sanctumExpirationMinutes: int('SANCTUM_EXPIRATION_MINUTES', 0),
    sanctumTokenableTypes: list('SANCTUM_TOKENABLE_TYPES', ['App\\Models\\User', 'App\\User']),
    bcryptRounds: int('BCRYPT_ROUNDS', 12),
  },

  users: {
    phoneColumn: str('USERS_PHONE_COLUMN', 'phone'),
    roleColumn: str('USERS_ROLE_COLUMN', 'role'),
    adminRoleValues: list('ADMIN_ROLE_VALUES', ['admin']),
  },

  http: {
    corsOrigins: list('CORS_ORIGINS', []),
    bodyLimit: str('BODY_LIMIT', '2mb'),
    rateLimitWindowMs: int('RATE_LIMIT_WINDOW_MINUTES', 15) * 60 * 1000,
    rateLimitMax: int('RATE_LIMIT_MAX', 1000),
    loginRateLimitMax: int('LOGIN_RATE_LIMIT_MAX', 20),
  },

  storage: {
    path: path.resolve(apiRoot, str('STORAGE_PATH', './storage')),
    publicPrefix: '/storage',
    maxFileSizeBytes: int('UPLOAD_MAX_MB', 10) * 1024 * 1024,
  },
});

/** Fail fast on settings that would make the app insecure or unusable. */
export function assertConfig() {
  const problems = [];
  if (!config.db.name) problems.push('DB_NAME is required');
  if (!config.db.user) problems.push('DB_USER is required');
  if (!config.auth.jwtSecret || (config.isProduction && config.auth.jwtSecret === 'change-me')) {
    problems.push('JWT_SECRET must be set to a long random value');
  }
  if (config.isProduction && config.auth.jwtSecret.length < 32) {
    problems.push('JWT_SECRET must be at least 32 characters in production');
  }
  if (problems.length) {
    throw new Error(`Invalid configuration:\n - ${problems.join('\n - ')}`);
  }
}
