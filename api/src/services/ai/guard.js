/**
 * AI safety rails: kill switch, per-feature switches, daily message limits, monthly budget,
 * and masking of personal data before anything is logged.
 */
import { config } from '../../config/env.js';
import { FEATURES } from '../../config/ai.js';
import { first, select } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';

const SETTINGS_TTL = 15_000;
let cache = { at: 0, values: {} };

export async function settings({ fresh = false } = {}) {
  if (!fresh && Date.now() - cache.at < SETTINGS_TTL) return cache.values;
  const rows = await select('select `name`, `value` from `ai_settings`');
  cache = { at: Date.now(), values: Object.fromEntries(rows.map((r) => [r.name, r.value])) };
  return cache.values;
}
export const clearSettingsCache = () => {
  cache = { at: 0, values: {} };
};

/** Why AI can't answer right now, or null when it can. */
export async function unavailableReason(feature) {
  if (!config.ai.enabled || !config.ai.apiKey || !config.ai.model) return 'disabled';
  const s = await settings();
  if (s.enabled === '0') return 'disabled';
  if (s[`feature_${feature}`] === '0') return 'disabled';
  if ((await monthCost()) >= config.ai.monthlyBudgetUsd) return 'budget';
  return null;
}

/** Public status for the clients (hide the button when off). */
export async function status() {
  const out = {};
  for (const f of Object.keys(FEATURES)) out[f] = !(await unavailableReason(f));
  const s = await settings();
  return {
    enabled: Object.values(out).some(Boolean),
    features: out,
    notice: s.notice || 'AI answers can be wrong. Prices, stock and orders come from our records; please confirm important details with our team.',
    whatsapp: config.ai.whatsapp,
  };
}

export async function monthCost() {
  const start = `${now().slice(0, 7)}-01 00:00:00`;
  const row = await first('select coalesce(sum(`cost_usd`), 0) as c from `ai_usage` where `created_at` >= ?', [start]);
  return Number(row?.c ?? 0);
}

/** Questions asked today by this user (or this guest browser / IP). */
export async function usedToday({ userId, visitorId, ipHash }) {
  const start = `${now().slice(0, 10)} 00:00:00`;
  if (userId) {
    const r = await first("select count(*) as n from `ai_usage` where `user_id` = ? and `created_at` >= ? and `status` in ('ok','error')", [userId, start]);
    return Number(r?.n ?? 0);
  }
  const r = await first(
    "select count(*) as n from `ai_usage` where `user_id` is null and (`visitor_id` = ? or `visitor_id` = ?) and `created_at` >= ? and `status` in ('ok','error')",
    [visitorId || '-', ipHash ? `ip:${ipHash}` : '-', start],
  );
  return Number(r?.n ?? 0);
}

export const dailyLimit = (userId) => (userId ? config.ai.userDailyMessages : config.ai.guestDailyMessages);

/** USD estimate from token counts (prices are per 1M tokens, set in .env). */
export function costOf(u) {
  const cached = u.cached_tokens || 0;
  const fresh = Math.max(0, (u.input_tokens || 0) - cached);
  return (fresh * config.ai.priceInputPer1M + cached * config.ai.priceCachedInputPer1M + (u.output_tokens || 0) * config.ai.priceOutputPer1M) / 1_000_000;
}

/**
 * Mask personal data: emails, Indian mobile numbers, Aadhaar-like 12-digit numbers, PAN,
 * card-like 13–19 digit numbers. Used for everything we log and everything sent to OpenAI.
 */
export function maskPii(text) {
  if (!text) return text;
  return String(text)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b(?:\d[ -]?){13,19}\b/g, '[number]')
    .replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, '[id-number]')
    .replace(/(?:\+?91[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/g, '[phone]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[pan]');
}
