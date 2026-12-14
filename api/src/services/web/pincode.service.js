/**
 * Pincode → city (district) and state, for the address forms on the website and the app.
 * Source: India Post data via api.postalpincode.in (free, no key; the old app used the same service).
 * Only the 6-digit pincode is sent. Results are cached in memory.
 */
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { states } from './catalog.service.js';

const cache = new Map();
const MAX_CACHE = 5000;

/** "Delhi" → our states-table spelling (e.g. "Delhi" / "NCT of Delhi"), so the state dropdown can select it */
async function matchState(name) {
  if (!name) return null;
  const list = await states().catch(() => []);
  const want = name.toLowerCase().replace(/[^a-z]/g, '');
  return list.find((s) => s.toLowerCase().replace(/[^a-z]/g, '') === want)
    ?? list.find((s) => s.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(s.toLowerCase()))
    ?? name;
}

export async function lookup(pin) {
  const code = String(pin ?? '').trim();
  if (!/^[1-9][0-9]{5}$/.test(code)) throw new AppError('Enter a valid 6 digit pincode', 422);
  if (cache.has(code)) return cache.get(code);

  let data;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${code}`, { signal: AbortSignal.timeout(6000) });
    data = await res.json();
  } catch (err) {
    logger.warn('pincode lookup failed', { error: String(err?.message ?? err).slice(0, 120) });
    throw new AppError('Could not look up this pincode right now. Please type the city and state.', 503);
  }
  const offices = Array.isArray(data) && data[0]?.Status === 'Success' ? data[0].PostOffice ?? [] : [];
  const out = offices.length
    ? {
        pincode: code,
        found: true,
        city: offices[0].District || offices[0].Block || null,
        state: await matchState(offices[0].State),
        areas: [...new Set(offices.map((o) => o.Name).filter(Boolean))].slice(0, 30),
      }
    : { pincode: code, found: false, city: null, state: null, areas: [] };

  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(code, out);
  return out;
}
