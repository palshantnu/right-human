/**
 * Website languages (browser only). The page is rendered in English; when a visitor picks another
 * language, PageTranslator swaps every visible text for its translation from POST /api/web/translate
 * (built-in words → DB cache → Google). Translations are also kept in localStorage per language.
 * Mark anything that must stay as it is with translate="no" (logo, prices, phone numbers, codes).
 */
import { apiFetch } from './api';

export const LANGUAGES = [
  { code: 'en', native: 'English' },
  { code: 'hi', native: 'हिंदी' },
  { code: 'bn', native: 'বাংলা' },
  { code: 'mr', native: 'मराठी' },
  { code: 'te', native: 'తెలుగు' },
  { code: 'ta', native: 'தமிழ்' },
  { code: 'gu', native: 'ગુજરાતી' },
  { code: 'kn', native: 'ಕನ್ನಡ' },
  { code: 'ur', native: 'اردو' },
  { code: 'ml', native: 'മലയാളം' },
] as const;
export type LangCode = (typeof LANGUAGES)[number]['code'];
export const RTL: ReadonlySet<string> = new Set(['ur']);

const LANG_KEY = 'rh_lang';
const CACHE_PREFIX = 'rh_tr_';
const CACHE_MAX = 4000; // entries kept per language in localStorage
export const LANG_EVENT = 'rh-lang-change';

export function getLang(): LangCode {
  if (typeof window === 'undefined') return 'en';
  const v = localStorage.getItem(LANG_KEY);
  return LANGUAGES.some((l) => l.code === v) ? (v as LangCode) : 'en';
}
export function setLang(code: LangCode) {
  localStorage.setItem(LANG_KEY, code);
  document.cookie = `${LANG_KEY}=${code}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: code }));
}

/* ── translation cache ─────────────────────────────────────────────── */

const memory = new Map<string, Map<string, string>>();
function cacheFor(lang: string): Map<string, string> {
  let m = memory.get(lang);
  if (!m) {
    m = new Map();
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + lang);
      if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) m.set(k, v);
    } catch {
      /* ignore broken cache */
    }
    memory.set(lang, m);
  }
  return m;
}
let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist(lang: string) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const m = cacheFor(lang);
    const entries = [...m.entries()].slice(-CACHE_MAX);
    try {
      localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      localStorage.removeItem(CACHE_PREFIX + lang); // storage full: start over
    }
  }, 500);
}

export const cached = (lang: string, text: string) => cacheFor(lang).get(text);

/** Fetches translations for texts not in the cache (batched; at most 150 texts / 60k chars per call). */
export async function fetchTranslations(lang: string, texts: string[]): Promise<void> {
  const cache = cacheFor(lang);
  const todo = [...new Set(texts)].filter((t) => !cache.has(t));
  const batches: string[][] = [];
  let cur: string[] = [];
  let size = 0;
  for (const t of todo) {
    if (cur.length && (cur.length >= 150 || size + t.length > 55_000)) {
      batches.push(cur);
      cur = [];
      size = 0;
    }
    if (t.length > 20_000) continue;
    cur.push(t);
    size += t.length;
  }
  if (cur.length) batches.push(cur);
  for (const b of batches) {
    try {
      const res = await apiFetch<{ data: Record<string, string> }>('/api/web/translate', { method: 'POST', body: { lang, texts: b } });
      for (const t of b) cache.set(t, res.data[t] ?? t);
    } catch {
      return; // offline / rate limited: keep English, retry on the next change
    }
  }
  persist(lang);
}
