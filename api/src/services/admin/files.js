/**
 * Uploads for the admin panel go where the old Laravel code put them: <LEGACY_PUBLIC_PATH>/<dir>/<name>
 * (public_path('images/sliders') etc.), so the website, the app and old URLs keep working.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { config } from '../../config/env.js';
import { AppError, ValidationError } from '../../utils/AppError.js';

const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']);
const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'text/csv': 'csv',
};

/** multipart/form-data parser for admin routes (files kept in memory, written by saveUpload). */
export const adminMultipart = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 20 },
}).any();

/** req.files from multer.any() → the file for a field (or undefined). */
export function fileOf(req, field) {
  return (req.files ?? []).find((f) => f.fieldname === field);
}

function extensionOf(file) {
  const fromName = path.extname(file.originalname ?? '').slice(1).toLowerCase();
  return (MIME_EXT[file.mimetype] ?? fromName ?? '').replace(/[^a-z0-9]/g, '');
}

/**
 * Validates and writes one file. kind: 'image' | 'pdf' | 'any'.
 * Name like Laravel's time().'.'.ext (plus a short random part so two files in one request never collide).
 */
export async function saveUpload(file, dir, { kind = 'image', field = file?.fieldname, maxBytes, base = 'legacy' } = {}) {
  if (!file) return null;
  // base 'legacy' = old Laravel public/ folder (LEGACY_PUBLIC_PATH); 'storage' = this API's /storage folder
  const root = base === 'storage' ? config.storage.path : config.legacy.publicPath;
  if (!root) throw new AppError('LEGACY_PUBLIC_PATH is not configured on the server.', 500);
  const ext = extensionOf(file);
  if (kind === 'image' && !IMAGE_EXT.has(ext)) throw new ValidationError({ [field]: [`The ${field} must be an image.`] });
  if (kind === 'pdf' && ext !== 'pdf') throw new ValidationError({ [field]: [`The ${field} must be a file of type: pdf.`] });
  if (maxBytes && file.size > maxBytes) {
    throw new ValidationError({ [field]: [`The ${field} must not be greater than ${Math.round(maxBytes / 1024)} kilobytes.`] });
  }
  const safeDir = dir.replace(/\.\./g, '').replace(/[^a-zA-Z0-9/_-]/g, '');
  const target = path.join(root, safeDir);
  await fs.mkdir(target, { recursive: true });
  const name = `${Math.floor(Date.now() / 1000)}${crypto.randomBytes(3).toString('hex')}.${ext}`;
  await fs.writeFile(path.join(target, name), file.buffer);
  return name;
}

/** @unlink(public_path(dir/name)) — never throws. */
export async function removeUpload(dir, name, base = 'legacy') {
  const root = base === 'storage' ? config.storage.path : config.legacy.publicPath;
  if (!name || !root) return;
  const safe = path.basename(String(name));
  await fs.unlink(path.join(root, dir, safe)).catch(() => {});
}
