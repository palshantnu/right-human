/**
 * Small engine for the old panel's simple "list / create / edit / status / delete" modules.
 * Each resource (see resources.js) describes its table and fields; anything special goes in hooks.
 *
 * Field spec: { type: 'string' | 'int' | 'number' | 'image' | 'file', required, label, dir (uploads), from (request key) }
 * Resource:   { table, perm, types, order, softDeletes, timestamps, status, fields, list(), hooks... }
 */
import { AppError, ValidationError } from '../../utils/AppError.js';
import { first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { fileOf, removeUpload, saveUpload } from './files.js';

const label = (name, spec) => spec.label ?? name.replace(/_/g, ' ');

/** Laravel ConvertEmptyStringsToNull + trim */
export function input(body, key) {
  const v = body?.[key];
  if (v === undefined) return undefined;
  if (typeof v === 'string') {
    const t = v.trim();
    return t === '' ? null : t;
  }
  return v;
}

function cast(value, type) {
  if (value === null || value === undefined) return value;
  if (type === 'int') return Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : value;
  if (type === 'number') return Number.isFinite(Number(value)) ? Number(value) : value;
  return value;
}

export async function findRow(res, id) {
  const row = await first(`select * from \`${res.table}\` where id = ?${res.softDeletes ? ' and deleted_at is null' : ''}`, [id]);
  if (!row) throw new AppError(`${res.title ?? 'Record'} not found.`, 404);
  return row;
}

/** Collects fields from body/files; validates required + numeric; uploads images. */
async function collect(res, req, existing) {
  const data = {};
  const errors = {};
  const uploads = [];
  for (const [name, spec] of Object.entries(res.fields)) {
    if (spec.type === 'image' || spec.type === 'file') {
      const file = fileOf(req, spec.from ?? name);
      if (file) uploads.push([name, spec, file]);
      else if (spec.required && !existing?.[name]) errors[spec.from ?? name] = [`The ${label(name, spec)} field is required.`];
      continue;
    }
    const v = input(req.body, spec.from ?? name);
    if (v === undefined && existing) continue; // field not sent on update → unchanged
    if ((v === null || v === undefined) && spec.required) {
      errors[spec.from ?? name] = [`The ${label(name, spec)} field is required.`];
      continue;
    }
    if (v !== null && v !== undefined && (spec.type === 'int' || spec.type === 'number') && !Number.isFinite(Number(v))) {
      errors[spec.from ?? name] = [`The ${label(name, spec)} must be a number.`];
      continue;
    }
    if (v !== null && v !== undefined && spec.options && !spec.options.map(String).includes(String(v))) {
      errors[spec.from ?? name] = [`The selected ${label(name, spec)} is invalid.`];
      continue;
    }
    data[name] = v === undefined ? spec.default ?? null : cast(v, spec.type);
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  for (const [name, spec, file] of uploads) {
    const saved = await saveUpload(file, spec.dir, { kind: spec.type === 'file' ? spec.kind ?? 'any' : 'image', field: spec.from ?? name, base: spec.base });
    // storage uploads keep the folder in the value ("blogs/x.jpg"), like Laravel's store()
    data[name] = spec.base === 'storage' ? `${spec.dir}/${saved}` : saved;
    if (existing?.[name] && spec.removeOld !== false) {
      if (spec.base === 'storage') await removeUpload(spec.dir, String(existing[name]).split('/').pop(), 'storage');
      else await removeUpload(spec.dir, existing[name]);
    }
  }
  return data;
}

export async function list(res, req) {
  if (res.list) return res.list(req);
  return select(`select * from \`${res.table}\`${res.softDeletes ? ' where deleted_at is null' : ''} order by ${res.order ?? 'id desc'}`);
}

export async function show(res, id) {
  return findRow(res, id);
}

export async function create(res, req) {
  let data = await collect(res, req, null);
  if (res.beforeCreate) data = (await res.beforeCreate(data, req)) ?? data;
  if (res.timestamps) Object.assign(data, { created_at: now(), updated_at: now() });
  const id = await insert(res.table, data);
  if (res.afterCreate) await res.afterCreate(id, data, req);
  return { id, message: res.messages?.created ?? 'Saved successfully!' };
}

export async function edit(res, id, req) {
  const row = await findRow(res, id);
  let data = await collect(res, req, row);
  if (res.beforeUpdate) data = (await res.beforeUpdate(data, row, req)) ?? data;
  if (res.timestamps) data.updated_at = now();
  if (Object.keys(data).length) await update(res.table, data, '`id` = ?', [id]);
  return { id: Number(id), message: res.messages?.updated ?? 'Updated successfully!' };
}

export async function destroy(res, id) {
  const row = await findRow(res, id);
  if (res.beforeDelete) await res.beforeDelete(row);
  if (res.softDeletes) await update(res.table, { deleted_at: now() }, '`id` = ?', [id]);
  else await remove(res.table, '`id` = ?', [id]);
  if (res.deleteFiles) for (const [col, dir] of res.deleteFiles) await removeUpload(dir, row[col]);
  return { message: res.messages?.deleted ?? 'Deleted successfully!' };
}

export async function setStatus(res, id, status) {
  if (!res.status) throw new AppError('Not Found', 404);
  const allowed = (res.statusValues ?? [0, 1]).map(String);
  if (!allowed.includes(String(status))) throw new ValidationError({ status: ['The selected status is invalid.'] });
  const row = await findRow(res, id);
  if (res.beforeStatus) await res.beforeStatus(row, Number(status));
  await update(res.table, { [res.status]: Number(status), ...(res.timestamps ? { updated_at: now() } : {}) }, '`id` = ?', [id]);
  return { message: res.messages?.status ?? 'Status updated successfully!' };
}
