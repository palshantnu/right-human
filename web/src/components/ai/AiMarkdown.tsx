import { Fragment, type ReactNode } from 'react';

/**
 * Tiny, safe renderer for AI answers: paragraphs, "- " / "1. " lists, **bold** and [text](https://…)
 * links. Builds React elements (never innerHTML), and only http(s) links are kept.
 */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${key}b${i}`}>{m[1]}</strong>);
    else {
      let href = m[3];
      try {
        const u = new URL(href);
        if (typeof window !== 'undefined' && u.host === window.location.host) href = `${u.pathname}${u.search}`;
      } catch {
        /* keep as is */
      }
      const external = /^https?:/.test(href);
      out.push(
        <a key={`${key}a${i}`} href={href} className="font-semibold text-primary-700 underline underline-offset-2" {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {m[2]}
        </a>,
      );
    }
    last = re.lastIndex;
    i += 1;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function AiMarkdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? 'ol' : 'ul';
    const k = `l${blocks.length}`;
    blocks.push(
      <Tag key={k} className={list.ordered ? 'list-decimal space-y-1 pl-5' : 'list-disc space-y-1 pl-5'}>
        {list.items.map((it, j) => (
          <li key={j}>{inline(it, `${k}-${j}`)}</li>
        ))}
      </Tag>,
    );
    list = null;
  };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const num = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || num) {
      const ordered = Boolean(num);
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? num)![1]);
      continue;
    }
    flush();
    if (!line.trim()) continue;
    const heading = /^#{1,4}\s+(.*)$/.exec(line);
    const k = `p${blocks.length}`;
    blocks.push(heading ? <p key={k} className="font-semibold text-ink">{inline(heading[1], k)}</p> : <p key={k}>{inline(line, k)}</p>);
  }
  flush();
  return <Fragment>{blocks}</Fragment>;
}
