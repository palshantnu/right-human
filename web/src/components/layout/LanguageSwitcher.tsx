'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { LANGUAGES, getLang, setLang, type LangCode } from '@/lib/i18n-client';

/** Globe + language list (native names, so the list itself is never translated). */
export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const [lang, setLocal] = useState<LangCode>('en');
  useEffect(() => setLocal(getLang()), []);
  return (
    <label translate="no" className={`notranslate relative flex h-10 items-center gap-1 rounded-full px-2 text-slate-700 hover:bg-slate-100 ${className}`}>
      <Icon name="globe" size={20} />
      <span className="sr-only">Language</span>
      <select
        value={lang}
        onChange={(e) => {
          const v = e.target.value as LangCode;
          setLocal(v);
          setLang(v);
        }}
        className="max-w-[5.5rem] cursor-pointer appearance-none bg-transparent text-small font-semibold focus:outline-none"
        aria-label="Language"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.native}
          </option>
        ))}
      </select>
    </label>
  );
}
