'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';
import { AI_OPEN_EVENT, aiFeedback, aiStatus, streamChat, type AiCard, type AiContext, type AiFeature, type AiStatus } from '@/lib/ai-client';
import { productImage } from '@/lib/assets';
import { authStorage } from '@/lib/auth-client';
import { loginUrl } from '@/lib/client-api';
import { formatINR } from '@/lib/format';
import { getLang } from '@/lib/i18n-client';
import { AiMarkdown } from './AiMarkdown';

type Msg = {
  key: string;
  role: 'user' | 'assistant';
  text: string;
  cards?: AiCard[];
  id?: number;
  rating?: 1 | -1;
  error?: boolean;
  login?: boolean;
};

const FEATURES: { id: AiFeature; label: string; icon: 'target' | 'search' | 'package'; hello: string; examples: string[] }[] = [
  {
    id: 'consultant',
    label: 'Business idea',
    icon: 'target',
    hello: 'Tell me your budget and where you live. I will suggest a business you can start with our machines, with an estimated cost.',
    examples: ['I have ₹50,000. Which business can I start?', 'Ice candy business kaise shuru karein?', 'Village me kaunsa business chalega?'],
  },
  {
    id: 'product_finder',
    label: 'Find a product',
    icon: 'search',
    hello: 'What do you need? I will find the right machine or kit with real prices.',
    examples: ['Pouch filling machine under ₹20,000', 'Machine to seal plastic pouches', 'Packaged drinking water plant'],
  },
  {
    id: 'order',
    label: 'My orders',
    icon: 'package',
    hello: 'Ask about your orders: status, payment or tracking.',
    examples: ['Where is my last order?', 'Is my payment done?'],
  },
];

const TOOL_TEXT: Record<string, string> = {
  search_products: 'Searching products…',
  get_product: 'Checking product details…',
  list_categories: 'Looking at categories…',
  search_knowledge: 'Checking our help articles…',
  get_my_orders: 'Checking your orders…',
  get_order: 'Checking your order…',
};

const CONV_KEY = 'rh_ai_conv_';
const PRODUCT_EXAMPLES = ['Is machine ka price kitna hai?', 'Iski specifications batao', 'Is machine se kitna kama sakte hain?', 'Isme kya kya milega? Training milegi?'];
const HIDE_ON = ['/user/login', '/partner/', '/product/checkout', '/product/Directcheckout'];

/** Floating "Ask Right Human AI" button + chat panel (every page). */
export function AiAssistant() {
  const pathname = usePathname();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [open, setOpen] = useState(false);
  const [feature, setFeature] = useState<AiFeature>('consultant');
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messages = threads[feature] ?? [];
  // page context: product page → that product, category page → that category (the customer can remove it)
  const [page, setPage] = useState<(AiContext & { label: string; key: string }) | null>(null);
  const [pageOff, setPageOff] = useState<string | null>(null);
  const pageCtx = page && pageOff !== page.key && feature !== 'order' ? page : null;

  useEffect(() => {
    aiStatus().then((s) => {
      setStatus(s);
      if (s?.enabled) document.documentElement.dataset.ai = 'on';
    });
  }, []);

  // read the page when the panel opens (the product / category name is the page's <h1>)
  useEffect(() => {
    if (!open) return;
    const heading = (document.querySelector('main h1, h1')?.textContent ?? '').trim().slice(0, 80);
    const product = pathname.match(/^\/product\/show\/(\d+)/);
    if (product) setPage({ variant_id: Number(product[1]), label: heading || 'This product', key: pathname });
    else if (/^\/(category|products)\/[^/]+/.test(pathname) && heading) setPage({ category: heading, label: heading, key: pathname });
    else setPage(null);
  }, [open, pathname]);

  const send = useCallback(
    async (text: string, f: AiFeature = feature) => {
      const q = text.trim();
      if (!q || busy) return;
      setInput('');
      const userMsg: Msg = { key: `u${Date.now()}`, role: 'user', text: q };
      const botKey = `a${Date.now()}`;
      setThreads((t) => ({ ...t, [f]: [...(t[f] ?? []), userMsg, { key: botKey, role: 'assistant', text: '' }] }));
      const patch = (fn: (m: Msg) => Msg) => setThreads((t) => ({ ...t, [f]: (t[f] ?? []).map((m) => (m.key === botKey ? fn(m) : m)) }));
      setBusy(true);
      setWorking('Thinking…');
      abort.current = new AbortController();
      await streamChat(
        {
          feature: f,
          message: q,
          conversation_id: sessionStorage.getItem(CONV_KEY + f),
          lang: getLang(),
          context: pageCtx && f !== 'order' ? { variant_id: pageCtx.variant_id, category: pageCtx.category } : null,
        },
        {
          onMeta: (d) => sessionStorage.setItem(CONV_KEY + f, d.conversation_id),
          onStatus: (d) => setWorking(TOOL_TEXT[d.tool] ?? 'Working…'),
          onDelta: (txt) => {
            setWorking(null);
            patch((m) => ({ ...m, text: m.text + txt }));
          },
          onCards: (items) => patch((m) => ({ ...m, cards: items })),
          onDone: (d) => patch((m) => ({ ...m, id: d.message_id })),
          onError: (e) => patch((m) => ({ ...m, text: m.text ? `${m.text}\n\n${e.message}` : e.message, error: true, login: e.code === 'login_required' })),
        },
        abort.current.signal,
      );
      setBusy(false);
      setWorking(null);
    },
    [busy, feature, pageCtx],
  );

  // other parts of the site can open the assistant (e.g. "Ask AI" in search)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ feature?: AiFeature; message?: string }>).detail ?? {};
      const f = d.feature ?? 'consultant';
      setFeature(f);
      setOpen(true);
      if (d.message) void send(d.message, f);
    };
    window.addEventListener(AI_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(AI_OPEN_EVENT, onOpen);
  }, [send]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, working]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, feature]);

  useEffect(() => () => abort.current?.abort(), []);

  if (!status?.enabled || HIDE_ON.some((p) => pathname.startsWith(p))) return null;
  const onProduct = pathname.startsWith('/product/show/');
  const current = FEATURES.find((f) => f.id === feature)!;
  const wa = `https://api.whatsapp.com/send?phone=${status.whatsapp}&text=${encodeURIComponent('Hi Right Human, I need help')}`;
  const loggedIn = Boolean(authStorage.get());

  const rate = (m: Msg, r: 1 | -1) => {
    const conv = sessionStorage.getItem(CONV_KEY + feature);
    if (!m.id || !conv) return;
    setThreads((t) => ({ ...t, [feature]: (t[feature] ?? []).map((x) => (x.key === m.key ? { ...x, rating: r } : x)) }));
    void aiFeedback(conv, m.id, r);
  };

  const newChat = () => {
    abort.current?.abort();
    sessionStorage.removeItem(CONV_KEY + feature);
    setThreads((t) => ({ ...t, [feature]: [] }));
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            'fixed right-4 z-50 flex items-center gap-2 rounded-full bg-accent-700 py-3 pr-4 pl-3 text-small font-semibold text-white shadow-card-hover ring-4 ring-white transition hover:bg-accent-800 lg:right-6 lg:bottom-24',
            onProduct ? 'bottom-[10.5rem]' : 'bottom-[9.5rem]',
          )}
        >
          <Icon name="sparkles" size={20} />
          <span className="hidden sm:inline">Ask Right Human AI</span>
          <span className="sm:hidden">Ask AI</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Right Human AI"
          className="fixed inset-0 z-[75] flex flex-col bg-white lg:inset-auto lg:right-6 lg:bottom-6 lg:h-[min(680px,calc(100vh-3rem))] lg:w-[420px] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200 lg:shadow-card-hover"
        >
          <header className="flex items-center gap-3 border-b border-slate-200 bg-accent-700 px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Icon name="sparkles" size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">Right Human AI</p>
              <p className="text-caption text-white/80">Answers from our product list and policies</p>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={newChat} className="rounded-lg px-2 py-1 text-caption font-semibold text-white/90 hover:bg-white/10">
                New chat
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-white/10">
              <Icon name="close" size={20} />
            </button>
          </header>

          <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 px-3 py-2" aria-label="What do you need help with?">
            {FEATURES.filter((f) => status.features[f.id]).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFeature(f.id)}
                aria-pressed={feature === f.id}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-small font-semibold transition',
                  feature === f.id ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 text-accent-600 hover:bg-surface',
                )}
              >
                <Icon name={f.icon} size={16} />
                {f.label}
              </button>
            ))}
          </nav>

          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto bg-surface/60 px-4 py-4" aria-live="polite">
            <div className="rounded-2xl rounded-tl-sm bg-white p-3 text-small text-accent-700 shadow-card">
              <p>{current.hello}</p>
              {feature === 'order' && !loggedIn && (
                <Link href={loginUrl(pathname)} className="mt-2 inline-block font-semibold text-primary-700 underline">
                  Log in to see your orders
                </Link>
              )}
            </div>
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {(pageCtx?.variant_id ? PRODUCT_EXAMPLES : current.examples).map((ex) => (
                  <button key={ex} type="button" onClick={() => send(ex)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-small text-accent-700 hover:border-primary-300">
                    {ex}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.key} className="flex justify-end" translate="no">
                  <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary-700 px-3 py-2 text-small whitespace-pre-wrap text-white">{m.text}</p>
                </div>
              ) : (
                <div key={m.key} className="space-y-2">
                  {(m.text || !busy) && (
                    <div
                      translate="no"
                      className={cn('max-w-[95%] space-y-2 rounded-2xl rounded-tl-sm bg-white p-3 text-small text-accent-700 shadow-card', m.error && 'border border-amber-200 bg-amber-50')}
                    >
                      <AiMarkdown text={m.text} />
                      {m.login && (
                        <Link href={loginUrl(pathname)} className="inline-block font-semibold text-primary-700 underline">
                          Log in
                        </Link>
                      )}
                    </div>
                  )}
                  {m.cards && m.cards.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1" translate="no">
                      {m.cards.map((c) => (
                        <Link key={c.variant_id} href={`/product/show/${c.variant_id}`} className="w-40 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card hover:shadow-card-hover">
                          <div className="relative aspect-square bg-surface">
                            <Image src={productImage(c.image)} alt="" fill sizes="160px" className="object-contain p-2" />
                          </div>
                          <div className="space-y-0.5 p-2">
                            <p className="line-clamp-2 text-caption font-semibold text-ink">{c.name}</p>
                            <p className="text-small font-bold text-ink">
                              {formatINR(c.price)}
                              {c.mrp > c.price && <span className="ml-1 text-caption font-normal text-accent-400 line-through">{formatINR(c.mrp)}</span>}
                            </p>
                            {c.stock === 'out_of_stock' && <p className="text-caption font-semibold text-red-700">Out of stock</p>}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.id && !m.error && (
                    <div className="flex items-center gap-1 text-caption text-accent-500">
                      <span>Was this helpful?</span>
                      <button type="button" onClick={() => rate(m, 1)} aria-pressed={m.rating === 1} aria-label="Helpful" className={cn('rounded-md px-1.5 py-0.5 hover:bg-white', m.rating === 1 && 'bg-green-100')}>
                        👍
                      </button>
                      <button type="button" onClick={() => rate(m, -1)} aria-pressed={m.rating === -1} aria-label="Not helpful" className={cn('rounded-md px-1.5 py-0.5 hover:bg-white', m.rating === -1 && 'bg-red-100')}>
                        👎
                      </button>
                    </div>
                  )}
                </div>
              ),
            )}
            {working && (
              <p className="flex items-center gap-2 text-small text-accent-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary-500" />
                {working}
              </p>
            )}
          </div>

          <div className="border-t border-slate-200 bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {pageCtx && (
              <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 px-2.5 py-1.5 text-caption text-primary-800">
                <Icon name={pageCtx.variant_id ? 'package' : 'search'} size={14} />
                <span className="min-w-0 flex-1 truncate">
                  Asking about: <strong className="font-semibold">{pageCtx.label}</strong>
                </span>
                <button type="button" onClick={() => setPageOff(pageCtx.key)} aria-label="Remove this product from the question" className="rounded p-0.5 hover:bg-primary-100">
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="rh-ai-input" className="sr-only">
                Your question
              </label>
              <textarea
                id="rh-ai-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder="Type your question…"
                className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-small focus:border-primary-500 focus:outline-none"
              />
              <button type="submit" disabled={busy || !input.trim()} className="h-11 rounded-xl bg-primary-700 px-4 text-small font-semibold text-white disabled:opacity-50">
                Send
              </button>
            </form>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[11px] leading-tight text-accent-400">{status.notice}</p>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1 rounded-full bg-whatsapp px-3 py-1.5 text-caption font-semibold text-white">
                <Icon name="whatsapp" size={14} />
                Talk to a person
              </a>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
