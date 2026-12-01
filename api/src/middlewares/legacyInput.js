/**
 * Request input exactly the way Laravel 8 built it for the old API:
 *  - JSON body when Content-Type contains "/json" (tolerates "application/json;" which the app sends)
 *  - urlencoded (PHP-style brackets) and multipart fields
 *  - query string merged under the body (body wins), like $request->all()
 *  - TrimStrings (except password fields) + ConvertEmptyStringsToNull
 * Result: req.input. Raw query stays in req.query ($_GET).
 */
import multer from 'multer';
import qs from 'qs';
import { config } from '../config/env.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.storage.maxFileSizeBytes, files: 10 } }).any();
const TRIM_EXCEPT = new Set(['current_password', 'password', 'password_confirmation']);

function normalize(value, key) {
  if (typeof value === 'string') {
    const v = TRIM_EXCEPT.has(key) ? value : value.trim();
    return v === '' ? null : v;
  }
  if (Array.isArray(value)) return value.map((v) => normalize(v));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v, k)]));
  }
  return value;
}

function readRaw(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(Object.assign(new Error('Payload too large'), { type: 'entity.too.large', status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const LIMIT = 20 * 1024 * 1024;

export async function legacyInput(req, res, next) {
  try {
    const type = String(req.get('content-type') ?? '').toLowerCase();
    let body = {};

    if (type.includes('multipart/form-data')) {
      await new Promise((resolve, reject) => upload(req, res, (err) => (err ? reject(err) : resolve())));
      body = req.body ?? {};
    } else if (!['GET', 'HEAD'].includes(req.method) || req.headers['content-length']) {
      const raw = await readRaw(req, LIMIT);
      req.rawBody = raw;
      if (type.includes('/json') || type.includes('+json')) {
        try {
          const parsed = JSON.parse(raw);
          body = parsed && typeof parsed === 'object' ? parsed : {};
        } catch {
          body = {};
        }
      } else if (type.includes('application/x-www-form-urlencoded')) {
        body = qs.parse(raw, { depth: 10, arrayLimit: 1000 });
      }
    }

    req.body = body;
    req.input = normalize({ ...req.query, ...(Array.isArray(body) ? {} : body) });
    next();
  } catch (err) {
    next(err);
  }
}

/** $request->key ?? route param */
export function input(req, key) {
  const value = req.input?.[key];
  if (value !== undefined) return value;
  return req.params?.[key] ?? null;
}
