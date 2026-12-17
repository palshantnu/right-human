/**
 * Website / app languages. Text goes through three steps, cheapest first:
 *   1. built-in words (src/data/ui-translations.js) — menus and buttons, no key needed
 *   2. the `translations` cache table (migration 003)
 *   3. Microsoft Azure Translator (AZURE_TRANSLATOR_KEY + AZURE_TRANSLATOR_REGION), or Google Cloud
 *      Translation v2 (GOOGLE_TRANSLATE_API_KEY) when no Azure key is set; then saved to the cache
 * Without a key, or when the service fails, the English text comes back unchanged.
 */
import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { UI_DICTIONARY } from '../data/ui-translations.js';
import { logger } from '../utils/logger.js';
import { legacyPool } from '../config/legacyDb.js';

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिंदी' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ur', name: 'Urdu', native: 'اردو', rtl: true },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം' },
];
const CODES = new Set(LANGUAGES.map((l) => l.code));
export const isLanguage = (code) => CODES.has(code);

// Words the translator must leave alone (brand names). Google reads translate="no", Azure reads class="notranslate".
const KEEP = ['Right Human', 'RightHuman', 'righthuman.in', 'WhatsApp', 'OTP', 'UPI'];
const KEEP_RE = new RegExp(KEEP.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

const sha1 = (s) => crypto.createHash('sha1').update(s).digest('hex');
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unescapeHtml = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const NO = '<span class="notranslate" translate="no">';
const NO_RE = /<span[^>]*\btranslate="no"[^>]*>(.*?)<\/span>/g;
const protect = (s) => escapeHtml(s).replace(KEEP_RE, (m) => `${NO}${m}</span>`);
// HTML (product descriptions) goes as it is: only the brand name is protected (it never appears in URLs).
const protectHtml = (s) => s.replace(/Right Human/g, `${NO}Right Human</span>`);
const unprotectHtml = (s) => s.replace(NO_RE, '$1');
const unprotect = (s) => unescapeHtml(s.replace(NO_RE, '$1'));

/** Only text with letters is worth translating (prices, phone numbers and codes are not). */
const translatable = (s) => /\p{L}{2,}/u.test(s);

// Daily character budget for the translator (in-memory, per API process).
let budget = { day: '', used: 0 };
function spend(chars) {
  const day = new Date().toISOString().slice(0, 10);
  if (budget.day !== day) budget = { day, used: 0 };
  if (budget.used + chars > config.translate.dailyCharLimit) return false;
  budget.used += chars;
  return true;
}

async function google(texts, lang, html) {
  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(config.translate.googleApiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: texts.map(html ? protectHtml : protect), source: 'en', target: lang, format: 'html' }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Google Translate ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return json.data.translations.map((t) => (html ? unprotectHtml : unprotect)(t.translatedText));
}

async function azure(texts, lang, html) {
  const url = `${config.translate.azureEndpoint}/translate?api-version=3.0&from=en&to=${encodeURIComponent(lang)}&textType=html`;
  const headers = { 'Content-Type': 'application/json', 'Ocp-Apim-Subscription-Key': config.translate.azureKey };
  if (config.translate.azureRegion) headers['Ocp-Apim-Subscription-Region'] = config.translate.azureRegion;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(texts.map((t) => ({ Text: (html ? protectHtml : protect)(t) }))),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Azure Translator ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return json.map((r) => (html ? unprotectHtml : unprotect)(r?.translations?.[0]?.text ?? ''));
}

const provider = () => (config.translate.azureKey ? azure : config.translate.googleApiKey ? google : null);

/** Splits texts into translator-sized requests (≤ 100 texts and ≈ 25k characters each). */
function chunks(texts) {
  const out = [];
  let cur = [];
  let size = 0;
  for (const t of texts) {
    if (cur.length && (cur.length >= 100 || size + t.length > 25_000)) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(t);
    size += t.length;
  }
  if (cur.length) out.push(cur);
  return out;
}

/**
 * Translates English texts to `lang`. Returns { [english]: translated } for every text given
 * (unchanged when it cannot be translated). Leading/trailing spaces are kept by the callers.
 */
export async function translateTexts(texts, lang, { html = false } = {}) {
  const unique = [...new Set(texts.map((t) => String(t ?? '').trim()).filter(Boolean))];
  const out = Object.fromEntries(unique.map((t) => [t, t]));
  if (lang === 'en' || !isLanguage(lang)) return out;

  const dict = UI_DICTIONARY[lang];
  let todo = [];
  for (const t of unique) {
    const word = html ? null : dict?.get(t.toLowerCase());
    if (word) out[t] = word;
    else if (translatable(t)) todo.push(t);
  }
  if (!todo.length) return out;

  // cache
  const key = (t) => sha1(html ? `html:${t}` : t);
  const hashes = new Map(todo.map((t) => [key(t), t]));
  const [rows] = await legacyPool.query('select src_hash, text from translations where lang = ? and src_hash in (?)', [lang, [...hashes.keys()]]);
  for (const r of rows) {
    const t = hashes.get(r.src_hash);
    if (t) out[t] = r.text;
    hashes.delete(r.src_hash);
  }
  todo = [...hashes.values()];
  const translate = provider();
  if (!todo.length || !translate) return out;
  if (!spend(todo.reduce((s, t) => s + t.length, 0))) {
    logger.warn('translate: daily character limit reached, sending English', { lang });
    return out;
  }

  // Azure / Google
  try {
    for (const part of chunks(todo)) {
      const translated = await translate(part, lang, html);
      const values = [];
      part.forEach((t, i) => {
        if (!translated[i]) return;
        out[t] = translated[i];
        values.push([lang, key(t), t, translated[i]]);
      });
      if (values.length) await legacyPool.query('insert ignore into translations (lang, src_hash, src, text) values ?', [values]);
    }
  } catch (err) {
    logger.error('translate: translator request failed', { err: err.message, lang });
  }
  return out;
}
