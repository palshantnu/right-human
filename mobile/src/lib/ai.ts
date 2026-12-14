/**
 * Right Human AI for the app. Calls our API (/api/ai/*), never OpenAI directly: the key is only on
 * the server. Answers stream as Server-Sent Events; React Native's fetch can't read a stream, so
 * XMLHttpRequest's progress events deliver the text as it arrives.
 */
import { config } from './config';

export type AiFeature = 'consultant' | 'product_finder' | 'order';
export type AiCard = { variant_id: number; name: string; price: number; mrp: number; stock: 'in_stock' | 'out_of_stock'; image: string | null };
export type AiStatus = { enabled: boolean; features: Record<AiFeature, boolean>; notice: string; whatsapp: string };
export type AiError = { code: string; message: string; handoff?: boolean };

export async function aiStatus(): Promise<AiStatus | null> {
  try {
    const res = await fetch(`${config.newApiUrl}/ai/status`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? null) as AiStatus | null;
  } catch {
    return null;
  }
}

type Handlers = {
  onMeta?: (d: { conversation_id: string }) => void;
  onStatus?: (d: { tool: string }) => void;
  onDelta?: (text: string) => void;
  onCards?: (items: AiCard[]) => void;
  onDone?: (d: { message_id: number; conversation_id: string }) => void;
  onError?: (e: AiError) => void;
};

/** Sends a question; returns a function that cancels it. */
export function streamChat(
  body: { feature: AiFeature; message: string; conversation_id?: string | null; lang?: string; visitor_id: string; context?: { variant_id?: number; category?: string } | null },
  h: Handlers,
  onEnd: () => void,
  token?: string | null,
): () => void {
  const xhr = new XMLHttpRequest();
  let seen = 0;
  let buf = '';
  let finished = false;
  const parse = () => {
    const text = xhr.responseText ?? '';
    buf += text.slice(seen);
    seen = text.length;
    let i: number;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const event = /^event: (.*)$/m.exec(block)?.[1];
      const data = /^data: (.*)$/m.exec(block)?.[1];
      if (!event || !data) continue;
      let d: any;
      try {
        d = JSON.parse(data);
      } catch {
        continue;
      }
      if (event === 'meta') h.onMeta?.(d);
      else if (event === 'status') h.onStatus?.(d);
      else if (event === 'delta') h.onDelta?.(d.text);
      else if (event === 'cards') h.onCards?.(d.items);
      else if (event === 'done') h.onDone?.(d);
      else if (event === 'error') h.onError?.(d);
    }
  };
  const end = () => {
    if (finished) return;
    finished = true;
    onEnd();
  };
  xhr.open('POST', `${config.newApiUrl}/ai/chat`);
  xhr.setRequestHeader('Content-Type', 'application/json');
  xhr.setRequestHeader('Accept', 'text/event-stream');
  if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
  xhr.onprogress = parse;
  xhr.onload = () => {
    if (xhr.status >= 400) {
      let message = 'Sorry, something went wrong. Please try again.';
      try {
        message = JSON.parse(xhr.responseText)?.message ?? message;
      } catch {
        /* not JSON */
      }
      h.onError?.({ code: String(xhr.status), message, handoff: true });
    } else parse();
    end();
  };
  xhr.onerror = () => {
    h.onError?.({ code: 'network', message: 'No internet connection. Please try again.', handoff: true });
    end();
  };
  xhr.send(JSON.stringify({ ...body, channel: 'app' }));
  return () => {
    finished = true;
    xhr.abort();
  };
}

export async function aiFeedback(conversation_id: string, message_id: number, rating: 1 | -1, visitor_id: string, token?: string | null): Promise<void> {
  await fetch(`${config.newApiUrl}/ai/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ conversation_id, message_id, rating, visitor_id }),
  }).catch(() => null);
}

export type AiSearchResult = { query: string; min_price: number | null; max_price: number | null; reply: string | null; ai: boolean; items: AiCard[] };

/** "pouch machine under 20k" → keywords + budget → matching products (POST /api/ai/search). */
export async function aiSearch(q: string, visitor_id: string): Promise<AiSearchResult | null> {
  try {
    const res = await fetch(`${config.newApiUrl}/ai/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ q, visitor_id }),
    });
    if (!res.ok) return null;
    return ((await res.json())?.data ?? null) as AiSearchResult | null;
  } catch {
    return null;
  }
}
