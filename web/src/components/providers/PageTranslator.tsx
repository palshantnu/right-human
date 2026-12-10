'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { LANG_EVENT, RTL, cached, fetchTranslations, getLang } from '@/lib/i18n-client';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'IFRAME', 'OPTION']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;
const hasWords = (s: string) => /\p{L}{2,}/u.test(s);

type TextState = { original: string; applied: string };
const texts = new WeakMap<Text, TextState>();
const attrs = new WeakMap<Element, Record<string, TextState>>();

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP_TAGS.has(e.tagName.toUpperCase()) || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate')) return true;
  }
  return false;
}

/** English text of a text node: what React last wrote (a value different from our translation). */
function originalOf(node: Text): string {
  const s = texts.get(node);
  const v = node.nodeValue ?? '';
  if (s && v === s.applied) return s.original;
  return v;
}
function originalAttr(el: Element, name: string): string | null {
  const v = el.getAttribute(name);
  if (v === null) return null;
  const s = attrs.get(el)?.[name];
  return s && v === s.applied ? s.original : v;
}

function collect(root: Node, nodes: Text[], els: Element[]) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!skipped(root.parentElement)) nodes.push(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  els.push(el);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => {
      if (n.nodeType === Node.ELEMENT_NODE) {
        const e = n as Element;
        if (SKIP_TAGS.has(e.tagName.toUpperCase()) || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) nodes.push(n as Text);
    else els.push(n as Element);
  }
}

/**
 * Translates the whole page into the chosen language and keeps it translated while React updates
 * it (MutationObserver). English is restored exactly when the visitor switches back.
 */
export function PageTranslator() {
  const pathname = usePathname();

  useEffect(() => {
    let lang = getLang();
    let observer: MutationObserver | null = null;
    let pending = new Set<Node>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const apply = (nodes: Text[], els: Element[]) => {
      for (const node of nodes) {
        const original = originalOf(node);
        const key = original.trim();
        if (!key || !hasWords(key)) continue;
        const tr = lang === 'en' ? key : cached(lang, key);
        if (!tr) continue;
        const value = lang === 'en' ? original : original.replace(key, tr);
        texts.set(node, { original, applied: value });
        if (node.nodeValue !== value) node.nodeValue = value;
      }
      for (const el of els) {
        for (const name of ATTRS) {
          const original = originalAttr(el, name);
          if (original === null || !hasWords(original)) continue;
          const tr = lang === 'en' ? original : cached(lang, original.trim());
          if (!tr) continue;
          attrs.set(el, { ...(attrs.get(el) ?? {}), [name]: { original, applied: tr } });
          if (el.getAttribute(name) !== tr) el.setAttribute(name, tr);
        }
      }
    };

    const run = async (roots: Node[]) => {
      const nodes: Text[] = [];
      const els: Element[] = [];
      roots.forEach((r) => r.isConnected && collect(r, nodes, els));
      if (lang !== 'en') {
        const want = new Set<string>();
        for (const n of nodes) {
          const k = originalOf(n).trim();
          if (k && hasWords(k) && !cached(lang, k)) want.add(k);
        }
        for (const el of els) for (const a of ATTRS) {
          const v = originalAttr(el, a)?.trim();
          if (v && hasWords(v) && !cached(lang, v)) want.add(v);
        }
        if (want.size) await fetchTranslations(lang, [...want]);
      }
      // The observer stays on: it ignores our own text changes (value === applied), and
      // re-applying an attribute with the same value causes no new mutation.
      apply(nodes, els);
    };

    const observe = () => {
      if (lang === 'en' || observer) return;
      observer = new MutationObserver((records) => {
        for (const r of records) {
          if (r.type === 'characterData') {
            const t = r.target as Text;
            if (texts.get(t)?.applied !== t.nodeValue) pending.add(t);
          } else if (r.type === 'attributes') pending.add(r.target);
          else r.addedNodes.forEach((n) => pending.add(n));
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          const roots = [...pending];
          pending = new Set();
          run(roots);
        }, 120);
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    };

    const setDocLang = () => {
      document.documentElement.lang = lang === 'en' ? 'en-IN' : lang;
      document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
    };

    const start = () => {
      setDocLang();
      observe(); // before the first pass, so content that appears meanwhile is not missed
      run([document.body]);
    };
    const onChange = () => {
      lang = getLang();
      if (lang === 'en') {
        observer?.disconnect();
        observer = null;
      }
      start();
    };

    if (lang !== 'en') start();
    window.addEventListener(LANG_EVENT, onChange);
    return () => {
      window.removeEventListener(LANG_EVENT, onChange);
      observer?.disconnect();
      clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
