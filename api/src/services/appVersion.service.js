/**
 * App update popup (GET /api/app/version) and the old-app force switch.
 * Values are set in admin → App Update (table app_settings); anything not set there falls back to api/.env (APP_*).
 */
import { config } from '../config/env.js';
import { ValidationError, forbidden } from '../utils/AppError.js';
import { select } from '../utils/legacy/db.js';
import { now } from '../utils/legacy/php.js';

const KEYS = ['android_latest', 'android_min', 'android_store_url', 'ios_latest', 'ios_min', 'ios_store_url', 'message', 'legacy_force', 'legacy_message'];
const VERSION = /^\d{1,4}(\.\d{1,4}){0,3}$/;
const isManager = (who) => who.adminType === '1' || who.adminType === '5';

/** Compare dotted versions ("2.0.10" > "2.0.9"); missing parts count as 0. */
export function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

function envDefaults() {
  const u = config.appUpdate;
  return {
    android_latest: u.android.latest,
    android_min: u.android.min,
    android_store_url: u.android.storeUrl,
    ios_latest: u.ios.latest,
    ios_min: u.ios.min,
    ios_store_url: u.ios.storeUrl,
    message: u.message,
    legacy_force: u.legacyForce ? '1' : '0',
    legacy_message: u.legacyMessage,
  };
}

let cache = null; // { at, value }
const TTL = 30_000;

/** Current settings: admin values over .env values. Cached for 30 s (every app start and old-app login reads it). */
export async function getSettings() {
  if (cache && Date.now() - cache.at < TTL) return cache.value;
  const value = envDefaults();
  try {
    const rows = await select('select name, value from app_settings');
    for (const r of rows) if (KEYS.includes(r.name) && r.value !== null) value[r.name] = String(r.value);
  } catch {
    // table not migrated yet: .env values only
  }
  const out = { ...value, legacy_force: value.legacy_force === '1' };
  cache = { at: Date.now(), value: out };
  return out;
}

export async function saveSettings(who, body = {}) {
  if (!isManager(who)) throw forbidden('Only the admin or a manager can change app update settings.');
  const errors = {};
  const next = {};
  for (const k of ['android_latest', 'android_min', 'ios_latest', 'ios_min']) {
    if (body[k] === undefined) continue;
    const v = String(body[k] ?? '').trim();
    if (v && !VERSION.test(v)) errors[k] = ['Use a version like 2.0.1'];
    next[k] = v;
  }
  for (const k of ['android_store_url', 'ios_store_url']) {
    if (body[k] === undefined) continue;
    const v = String(body[k] ?? '').trim();
    if (v && !/^https:\/\/\S{8,500}$/.test(v)) errors[k] = ['Enter the full https:// store link'];
    next[k] = v;
  }
  for (const k of ['message', 'legacy_message']) {
    if (body[k] === undefined) continue;
    const v = String(body[k] ?? '').trim();
    if (v.length > 300) errors[k] = ['Keep it under 300 characters'];
    next[k] = v;
  }
  if (body.legacy_force !== undefined) next.legacy_force = body.legacy_force ? '1' : '0';

  const cur = { ...(await getSettings()), ...next };
  for (const os of ['android', 'ios']) {
    const latest = cur[`${os}_latest`];
    const min = cur[`${os}_min`];
    if (latest && min && compareVersions(min, latest) > 0) errors[`${os}_min`] = ['Minimum version cannot be higher than the latest version'];
    if ((latest || min) && !cur[`${os}_store_url`]) errors[`${os}_store_url`] = ['Add the store link, or the popup cannot open the store'];
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);

  const ts = now();
  for (const [name, value] of Object.entries(next)) {
    await select(
      'insert into app_settings (name, value, updated_by, updated_at) values (?, ?, ?, ?) on duplicate key update value = values(value), updated_by = values(updated_by), updated_at = values(updated_at)',
      [name, value, who.userId ?? null, ts],
    );
  }
  cache = null;
  return { message: 'App update settings saved' };
}

/** For the new app: is `version` on `platform` older than the latest / minimum? */
export async function check({ platform, version }) {
  const s = await getSettings();
  const os = platform === 'ios' ? 'ios' : 'android';
  const latest = s[`${os}_latest`];
  const min = s[`${os}_min`];
  const storeUrl = s[`${os}_store_url`];
  const current = String(version || '').trim().slice(0, 20);
  const force = Boolean(current && min && storeUrl && compareVersions(current, min) < 0);
  const update = force || Boolean(current && latest && storeUrl && compareVersions(current, latest) < 0);
  return {
    platform: os,
    current,
    latest: latest || null,
    min: min || null,
    update,
    force,
    store_url: storeUrl || null,
    message: s.message || (force ? 'This version is no longer supported. Please update the app to continue.' : 'A new version of Right Human is available with new features and fixes.'),
  };
}
