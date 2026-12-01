/**
 * How Laravel 8 serialized Eloquent models to JSON (as opposed to DB::table rows,
 * which are returned exactly as MySQL gives them).
 *  - date columns → "2024-01-31T10:15:00.000000Z" (app timezone converted to UTC)
 *  - User: $hidden fields removed, profile_photo_url appended
 */
import { config } from '../../config/env.js';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/;

function offsetMinutes(timeZone, utcMs) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(utcMs));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return (asUtc - utcMs) / 60000;
}

/** 'YYYY-MM-DD HH:MM:SS' (app timezone) → Laravel ISO string in UTC. */
export function toLaravelIso(value) {
  if (value === null || value === undefined || value === '') return null;
  const m = DATE_RE.exec(String(value));
  if (!m) return value;
  if (m[1] === '0000') return '-000001-11-30T00:00:00.000000Z';
  const naiveUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  const utc = naiveUtc - offsetMinutes(config.legacy.timezone, naiveUtc) * 60000;
  return new Date(utc).toISOString().replace(/\.(\d{3})Z$/, '.$1000Z');
}

const DEFAULT_DATES = ['created_at', 'updated_at'];

/** Serialize an Eloquent model row (SELECT * or a select() list). */
export function model(row, { dates = [], softDeletes = false } = {}) {
  if (!row) return row;
  const out = { ...row };
  const cols = [...DEFAULT_DATES, ...(softDeletes ? ['deleted_at'] : []), ...dates];
  for (const col of cols) {
    if (col in out) out[col] = toLaravelIso(out[col]);
  }
  return out;
}

export const models = (rows, options) => rows.map((r) => model(r, options));

const USER_HIDDEN = ['password', 'remember_token', 'two_factor_recovery_codes', 'two_factor_secret'];
const USER_SENSITIVE = ['password', 'password_show', 'remember_token', 'two_factor_recovery_codes', 'two_factor_secret'];

function profilePhotoUrl(user) {
  if (user.profile_photo_path) return `${config.legacy.appUrl}/storage/${user.profile_photo_path}`;
  const initials = String(user.name ?? '')
    .split(' ')
    .map((s) => [...s].slice(0, 1).join(''))
    .join(' ')
    .trim();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials).replace(/%20/g, '+')}&color=7F9CF5&background=EBF4FF`;
}

/** App\Models\User → JSON (SoftDeletes, email_verified_at cast, $hidden, $appends). */
export function userModel(row, { renameIdTo } = {}) {
  if (!row) return row;
  const out = model(row, { softDeletes: true, dates: ['email_verified_at'] });
  for (const key of USER_HIDDEN) delete out[key];
  if (config.legacy.hideSensitiveUserFields) delete out.password_show;
  if (renameIdTo) {
    const id = out.id;
    delete out.id;
    out[renameIdTo] = id;
  }
  out.profile_photo_url = profilePhotoUrl(row);
  return out;
}

/** DB::table('users') rows: returned raw by Laravel; we strip credentials when the switch is on. */
export function rawUser(row) {
  if (!row || !config.legacy.hideSensitiveUserFields) return row;
  const out = { ...row };
  for (const key of USER_SENSITIVE) delete out[key];
  return out;
}
