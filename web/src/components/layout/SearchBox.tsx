'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/icons/Icon';
import { openAi } from '@/lib/ai-client';
import { apiFetch } from '@/lib/api';
import { productImage } from '@/lib/assets';
import { productHref } from '@/lib/catalog';
import { formatINR } from '@/lib/format';
import type { ApiEnvelope } from '@/types/api';

type Suggestion = { variant_id: number; name: string; image: string | null; price: number };

/** Header search with live suggestions (old /search/suggestion + /search/product). */
export function SearchBox({ className, onDone }: { className?: string; onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setItems([]);
      return undefined;
    }
    timer.current = window.setTimeout(() => {
      apiFetch<ApiEnvelope<Suggestion[]>>(`/api/web/search/suggest?q=${encodeURIComponent(q.trim())}`)
        .then((r) => setItems(r.data))
        .catch(() => setItems([]));
    }, 250);
    return () => window.clearTimeout(timer.current);
  }, [q]);

  // "Ask AI" row: only when the assistant is on (AiAssistant sets data-ai on <html>)
  const askAi = q.trim().length >= 3 && typeof document !== 'undefined' && document.documentElement.dataset.ai === 'on';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setOpen(false);
    onDone?.();
    router.push(`/products?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <form role="search" onSubmit={submit} className={`relative ${className ?? ''}`}>
      <label htmlFor={`${listId}-input`} className="sr-only">Search products</label>
      <input
        id={`${listId}-input`}
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder="Search machines, kits, raw material…"
        autoComplete="off"
        aria-controls={listId}
        className="h-10 w-full rounded-full border border-slate-300 bg-surface pr-10 pl-4 text-small text-ink placeholder:text-slate-500 focus:border-primary-600 focus:bg-white"
      />
      <button type="submit" className="absolute top-1/2 right-1 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100" aria-label="Search">
        <Icon name="search" size={18} />
      </button>
      {open && (items.length || askAi) ? (
        <ul id={listId} className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card-hover">
          {items.map((s) => (
            <li key={s.variant_id}>
              <Link href={productHref(s.variant_id)} onClick={() => onDone?.()} className="flex items-center gap-3 px-3 py-2 hover:bg-surface">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                  <Image src={productImage(s.image)} alt="" fill sizes="40px" className="object-contain" />
                </span>
                <span className="min-w-0 flex-1 truncate text-small text-ink">{s.name}</span>
                <span className="shrink-0 text-caption font-semibold text-slate-600">{formatINR(s.price)}</span>
              </Link>
            </li>
          ))}
          {askAi && (
            <li className="border-t border-slate-100">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  onDone?.();
                  openAi({ feature: 'product_finder', message: q.trim() });
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-small text-ink hover:bg-surface"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-700 text-white">
                  <Icon name="sparkles" size={18} />
                </span>
                <span className="min-w-0 flex-1 truncate">
                  Ask AI: <strong>{q.trim()}</strong>
                </span>
              </button>
            </li>
          )}
        </ul>
      ) : null}
    </form>
  );
}
