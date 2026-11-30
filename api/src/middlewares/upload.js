/**
 * File uploads with multer, stored under STORAGE_PATH/<folder>/ and served at /storage/<folder>/...
 * (same layout as Laravel's `$file->store('<folder>', 'public')` + `php artisan storage:link`).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config/env.js';
import { ValidationError } from '../utils/AppError.js';

export const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

/**
 * uploadSingle('image', { folder: 'blogs', mimes: IMAGE_MIMES })
 * Sets req.file with an extra `relativePath` ("blogs/abc.jpg").
 */
export function uploadSingle(field, { folder = 'uploads', mimes = IMAGE_MIMES, maxBytes } = {}) {
  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/\.\./g, '');

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.join(config.storage.path, safeFolder);
      fs.mkdir(dir, { recursive: true }, (err) => cb(err, dir));
    },
    filename: (_req, file, cb) => {
      // 40 random chars like Laravel's Str::random(40) hash names; extension from the MIME type, not the user.
      const name = crypto.randomBytes(20).toString('hex') + (EXTENSIONS[file.mimetype] ?? '');
      cb(null, name);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: maxBytes ?? config.storage.maxFileSizeBytes, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (mimes.includes(file.mimetype)) return cb(null, true);
      const allowed = mimes.map((m) => EXTENSIONS[m]?.slice(1) ?? m).join(', ');
      cb(new ValidationError({ [field]: [`The ${field} field must be a file of type: ${allowed}.`] }));
    },
  });

  const handler = upload.single(field);
  return (req, res, next) =>
    handler(req, res, (err) => {
      if (err) return next(err);
      if (req.file) req.file.relativePath = `${safeFolder}/${req.file.filename}`;
      next();
    });
}

/** Absolute public URL for a stored file ("blogs/abc.jpg" → https://api.../storage/blogs/abc.jpg). */
export function storageUrl(relativePath) {
  if (!relativePath) return null;
  if (/^https?:\/\//.test(relativePath)) return relativePath;
  return `${config.appUrl}${config.storage.publicPrefix}/${relativePath.replace(/^\/+/, '')}`;
}
