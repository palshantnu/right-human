/** Store-version check for the new mobile app's update popup (GET /api/app/version). */
import { config } from '../config/env.js';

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

export function check({ platform, version }) {
  const os = platform === 'ios' ? 'ios' : 'android';
  const c = config.appUpdate[os];
  const current = String(version || '').trim().slice(0, 20);
  const force = Boolean(current && c.min && c.storeUrl && compareVersions(current, c.min) < 0);
  const update = force || Boolean(current && c.latest && c.storeUrl && compareVersions(current, c.latest) < 0);
  return {
    platform: os,
    current,
    latest: c.latest || null,
    min: c.min || null,
    update,
    force,
    store_url: c.storeUrl || null,
    message: config.appUpdate.message || (force ? 'This version is no longer supported. Please update the app to continue.' : 'A new version of Right Human is available with new features and fixes.'),
  };
}
