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
    bcryptRounds: int('BCRYPT_ROUNDS', 10),
  },

  users: {
    phoneColumn: str('USERS_PHONE_COLUMN', 'phone'),
    // Old Laravel admin let users.type 1 (super admin), 4 (staff) and 5 (manager) into the admin panel.
    roleColumn: str('USERS_ROLE_COLUMN', 'type'),
    adminRoleValues: list('ADMIN_ROLE_VALUES', ['1', '4', '5']),
  },

  http: {
    corsOrigins: list('CORS_ORIGINS', []),
    bodyLimit: str('BODY_LIMIT', '2mb'),
    rateLimitWindowMs: int('RATE_LIMIT_WINDOW_MINUTES', 15) * 60 * 1000,
    rateLimitMax: int('RATE_LIMIT_MAX', 1000),
    loginRateLimitMax: int('LOGIN_RATE_LIMIT_MAX', 20),
  },

  /**
   * Compatibility layer for the old Laravel API (/api/* used by the live mobile app).
   * Behaviour mirrors Laravel; the switches below exist to close known holes later.
   */
  legacy: {
    // Base URL Laravel used for url() / asset() (old site domain)
    appUrl: str('LEGACY_APP_URL', 'https://righthuman.in').replace(/\/+$/, ''),
    timezone: str('APP_TIMEZONE', 'Asia/Kolkata'),
    // Old Laravel public/ folder, served at /public/* (images, videos, pdfs the app loads)
    publicPath: str('LEGACY_PUBLIC_PATH', '') ? path.resolve(apiRoot, str('LEGACY_PUBLIC_PATH', '')) : '',
    // Laravel returned OTPs in API responses. Keep true until the app no longer reads them.
    returnOtpInResponse: bool('LEGACY_RETURN_OTP_IN_RESPONSE', true),
    // Strip password hashes / plaintext password_show / 2FA secrets from user rows in responses.
    hideSensitiveUserFields: bool('LEGACY_HIDE_SENSITIVE_USER_FIELDS', true),
    // buy-now returned the whole payment_gateways row including gateway_secret_key.
    hideGatewaySecret: bool('LEGACY_HIDE_GATEWAY_SECRET', true),
    rateLimitPerMinute: int('LEGACY_RATE_LIMIT_PER_MINUTE', 60),
    fast2sms: {
      apiKey: str('FAST2SMS_API_KEY', ''),
      senderId: str('FAST2SMS_SENDER_ID', 'RIGTHU'),
      templateId: str('FAST2SMS_TEMPLATE_ID', '183076'),
      // DLT template for admin order-status SMS (OrderController::orderprocess)
      orderTemplateId: str('FAST2SMS_ORDER_TEMPLATE_ID', '188236'),
    },
    firebaseCredentialsPath: str('FIREBASE_CREDENTIALS_PATH', '')
      ? path.resolve(apiRoot, str('FIREBASE_CREDENTIALS_PATH', ''))
      : '',
  },

  /**
   * Public address of the NEW website (Next.js), used for links we create: partner invites and
   * referral links. Staging: https://web.righthumanproduct.com. Empty = LEGACY_APP_URL (after go-live
   * both are https://righthuman.in).
   */
  websiteUrl: (str('WEBSITE_URL', '') || str('LEGACY_APP_URL', 'https://righthuman.in')).replace(/\/+$/, ''),

  /**
   * Website / app languages: product and page text is machine-translated and cached in the DB.
   * Microsoft Azure Translator when AZURE_TRANSLATOR_KEY is set, else Google Cloud Translation v2.
   */
  translate: {
    azureKey: str('AZURE_TRANSLATOR_KEY', ''),
    // The Translator resource's "Location/Region" (e.g. centralindia); leave empty only for a global resource
    azureRegion: str('AZURE_TRANSLATOR_REGION', ''),
    azureEndpoint: str('AZURE_TRANSLATOR_ENDPOINT', 'https://api.cognitive.microsofttranslator.com').replace(/\/+$/, ''),
    googleApiKey: str('GOOGLE_TRANSLATE_API_KEY', ''),
    // Cost guard: characters sent to the translator per day across all visitors (cached text is free)
    dailyCharLimit: int('TRANSLATE_DAILY_CHAR_LIMIT', 2000000),
  },

  /**
   * Checkout. Plain cash on delivery is off (owner, 14 Dec 2026); full online payment, wallet and
   * "advance now, rest on delivery" stay. Set CHECKOUT_COD_ENABLED=true to bring COD back.
   * The old app's /api/*cod endpoints are not affected (the live app must keep working).
   */
  checkout: {
    codEnabled: bool('CHECKOUT_COD_ENABLED', false),
  },

  /**
   * New mobile app update popup (GET /api/app/version). latest → "Update available" (can skip);
   * min → "Update required" (cannot skip). Empty = no popup.
   */
  appUpdate: {
    android: {
      latest: str('APP_ANDROID_LATEST_VERSION', ''),
      min: str('APP_ANDROID_MIN_VERSION', ''),
      storeUrl: str('APP_ANDROID_STORE_URL', 'https://play.google.com/store/apps/details?id=com.righthumanapp'),
    },
    ios: {
      latest: str('APP_IOS_LATEST_VERSION', ''),
      min: str('APP_IOS_MIN_VERSION', ''),
      storeUrl: str('APP_IOS_STORE_URL', ''),
    },
    message: str('APP_UPDATE_MESSAGE', ''),
    /**
     * The OLD app has no update check. When true, its login (verifyotppost) and add-to-cart (addtocart)
     * answer { status: false, message } so it shows "please update" in its own toast. Requests from the new
     * app carry an X-App-Version header and are never blocked. Order/payment endpoints are never blocked
     * (the old app calls them after Razorpay has taken the money). Turn on only after the new app is live
     * on the Play Store and righthuman.in/api points to this API.
     */
    legacyForce: bool('LEGACY_FORCE_UPDATE', false),
    legacyMessage: str(
      'LEGACY_FORCE_UPDATE_MESSAGE',
      'A new Right Human app is available. Please update the app from the Play Store to continue.',
    ),
  },

  /**
   * AI assistant (OpenAI). The key lives only in api/.env on the server; web, admin and the app
   * never see it. The model name is always read from OPENAI_MODEL (never hard-coded).
   */
  ai: {
    apiKey: str('OPENAI_API_KEY', ''),
    model: str('OPENAI_MODEL', ''),
    reasoningEffort: str('OPENAI_REASONING_EFFORT', 'low'),
    enabled: bool('AI_ENABLED', false),
    guestDailyMessages: int('AI_GUEST_DAILY_MESSAGES', 30),
    userDailyMessages: int('AI_USER_DAILY_MESSAGES', 100),
    monthlyBudgetUsd: Number(str('AI_MONTHLY_BUDGET_USD', '50')) || 50,
    logRetentionDays: int('AI_LOG_RETENTION_DAYS', 180),
    // USD per 1M tokens, for the cost log / budget (set to the price of the model in OPENAI_MODEL)
    priceInputPer1M: Number(str('AI_PRICE_INPUT_PER_1M', '1.25')) || 0,
    priceCachedInputPer1M: Number(str('AI_PRICE_CACHED_INPUT_PER_1M', '0.125')) || 0,
    priceOutputPer1M: Number(str('AI_PRICE_OUTPUT_PER_1M', '10')) || 0,
    whatsapp: str('AI_WHATSAPP_NUMBER', '918000749595'),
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
