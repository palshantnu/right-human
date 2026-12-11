/**
 * App languages. Screens are written in English; t('Add to cart') returns the chosen language's
 * text from POST {api}/web/translate (built-in words → DB cache → Google), cached on the phone.
 * Unknown texts show in English first and switch as soon as their translation arrives.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { config } from './config';

export const LANGUAGES = [
  { code: 'en', native: 'English', name: 'English' },
  { code: 'hi', native: 'हिंदी', name: 'Hindi' },
  { code: 'bn', native: 'বাংলা', name: 'Bengali' },
  { code: 'mr', native: 'मराठी', name: 'Marathi' },
  { code: 'te', native: 'తెలుగు', name: 'Telugu' },
  { code: 'ta', native: 'தமிழ்', name: 'Tamil' },
  { code: 'gu', native: 'ગુજરાતી', name: 'Gujarati' },
  { code: 'kn', native: 'ಕನ್ನಡ', name: 'Kannada' },
  { code: 'ur', native: 'اردو', name: 'Urdu' },
  { code: 'ml', native: 'മലയാളം', name: 'Malayalam' },
] as const;
export type LangCode = (typeof LANGUAGES)[number]['code'];

const LANG_KEY = 'rh_lang';
const CACHE_PREFIX = 'rh_tr_';
const hasWords = (s: string) => /\p{L}{2,}/u.test(s);

type Ctx = { lang: LangCode; setLang: (l: LangCode) => void; t: (text: string) => string; th: (html: string) => string };
const I18n = createContext<Ctx>({ lang: 'en', setLang: () => undefined, t: (s) => s, th: (s) => s });

async function post(lang: string, texts: string[], html: boolean): Promise<Record<string, string>> {
  const res = await fetch(`${config.newApiUrl}/web/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ lang, texts, ...(html ? { format: 'html' } : {}) }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { data: Record<string, string> }).data ?? {};
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');
  const [version, setVersion] = useState(0);
  const cache = useRef(new Map<string, string>()); // key: 't:' / 'h:' + English
  const queue = useRef({ text: new Set<string>(), html: new Set<string>() });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((v) => {
      if (LANGUAGES.some((l) => l.code === v)) setLangState(v as LangCode);
    });
  }, []);

  // load the phone cache for the language
  useEffect(() => {
    cache.current = new Map();
    if (lang === 'en') return setVersion((v) => v + 1);
    AsyncStorage.getItem(CACHE_PREFIX + lang).then((raw) => {
      try {
        if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) cache.current.set(k, v);
      } catch {
        /* broken cache */
      }
      setVersion((v) => v + 1);
    });
  }, [lang]);

  const persist = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const entries = [...cache.current.entries()].slice(-3000);
      AsyncStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(Object.fromEntries(entries))).catch(() => undefined);
    }, 800);
  }, [lang]);

  const flush = useCallback(async () => {
    const texts = [...queue.current.text];
    const htmls = [...queue.current.html];
    queue.current = { text: new Set(), html: new Set() };
    try {
      for (let i = 0; i < texts.length; i += 120) {
        const part = texts.slice(i, i + 120);
        const out = await post(lang, part, false);
        part.forEach((s) => cache.current.set(`t:${s}`, out[s] ?? s));
      }
      for (const h of htmls) {
        if (h.length > 20000) continue;
        const out = await post(lang, [h], true);
        cache.current.set(`h:${h}`, out[h] ?? h);
      }
      persist();
      setVersion((v) => v + 1);
    } catch {
      /* offline: English stays */
    }
  }, [lang, persist]);

  const want = useCallback(
    (kind: 'text' | 'html', s: string) => {
      queue.current[kind].add(s);
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 150);
    },
    [flush],
  );

  const t = useCallback(
    (text: string) => {
      if (lang === 'en' || !text) return text;
      const key = text.trim();
      if (!hasWords(key)) return text;
      const hit = cache.current.get(`t:${key}`);
      if (hit !== undefined) return text.replace(key, hit);
      want('text', key);
      return text;
    },
    // version: re-create t (and re-render screens) when translations arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, want, version],
  );
  const th = useCallback(
    (html: string) => {
      if (lang === 'en' || !html) return html;
      const hit = cache.current.get(`h:${html}`);
      if (hit !== undefined) return hit;
      want('html', html);
      return html;
    },
    // version: re-create t (and re-render screens) when translations arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, want, version],
  );

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => undefined);
  }, []);

  const value = useMemo(() => ({ lang, setLang, t, th }), [lang, setLang, t, th]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export const useI18n = () => useContext(I18n);
export const useT = () => useContext(I18n).t;

/** Translates string children; anything else (numbers, nested elements) is left as it is. */
export function useTx() {
  const t = useT();
  return (children: ReactNode): ReactNode => (typeof children === 'string' ? t(children) : children);
}
