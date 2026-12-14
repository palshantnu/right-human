'use client';

/**
 * Right Human AI (browser side). Everything goes through our API (/api/ai/*); the OpenAI key is
 * only on the server. Chat answers stream as Server-Sent Events.
 */
import { apiBaseUrl } from './api';
import { authStorage } from './auth-client';
import { visitorId } from './referral-client';

export type AiFeature = 'consultant' | 'product_finder' | 'order';
export type AiCard = {
  variant_id: number;
  name: string;
  category: string | null;
  price: number;
  mrp: number;
  stock: 'in_stock' | 'out_of_stock';
  image: string | null;
  url: string;
};
export type AiStatus = { enabled: boolean; features: Record<AiFeature, boolean>; notice: string; whatsapp: string };
export type AiError = { code: string; message: string; handoff?: boolean };

/** Page the chat was opened from: the AI answers about that product / category first. */
export type AiContext = { variant_id?: number; category?: string };

export const AI_OPEN_EVENT = 'rh-ai-open';
/** Open the assistant from anywhere: openAi({ feature: 'product_finder', message: 'pouch machine under 20000' }) */
export const openAi = (detail: { feature?: AiFeature; message?: string } = {}) => window.dispatchEvent(new CustomEvent(AI_OPEN_EVENT, { detail }));

const headers = (): Record<string, string> => {
  const h: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = authStorage.get();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
};

export async function aiStatus(): Promise<AiStatus | null> {
  try {
    const res = await fetch(`${apiBaseUrl()}/api/ai/status`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    return (await res.json()).data as AiStatus;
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

export async function streamChat(
  body: { feature: AiFeature; message: string; conversation_id?: string | null; lang?: string; context?: AiContext | null },
  h: Handlers,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}/api/ai/chat`, {
      method: 'POST',
      headers: { ...headers(), Accept: 'text/event-stream' },
      body: JSON.stringify({ ...body, channel: 'web', visitor_id: visitorId() }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name !== 'AbortError') h.onError?.({ code: 'network', message: 'Could not connect. Check your internet and try again.', handoff: true });
    return;
  }
  if (!res.ok || !res.body) {
    const json = await res.json().catch(() => null);
    h.onError?.({ code: String(res.status), message: json?.message ?? 'Sorry, something went wrong. Please try again.', handoff: true });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const event = /^event: (.*)$/m.exec(block)?.[1];
        const data = /^data: (.*)$/m.exec(block)?.[1];
        if (!event || !data) continue;
        const d = JSON.parse(data);
        if (event === 'meta') h.onMeta?.(d);
        else if (event === 'status') h.onStatus?.(d);
        else if (event === 'delta') h.onDelta?.(d.text);
        else if (event === 'cards') h.onCards?.(d.items);
        else if (event === 'done') h.onDone?.(d);
        else if (event === 'error') h.onError?.(d);
      }
    }
  } catch (err) {
    if ((err as Error).name !== 'AbortError') h.onError?.({ code: 'network', message: 'The connection was interrupted. Please try again.', handoff: true });
  }
}

export async function aiFeedback(conversation_id: string, message_id: number, rating: 1 | -1): Promise<void> {
  await fetch(`${apiBaseUrl()}/api/ai/feedback`, { method: 'POST', headers: headers(), body: JSON.stringify({ conversation_id, message_id, rating, visitor_id: visitorId() }) }).catch(() => null);
}

export type AiSearchResult = { query: string; min_price: number | null; max_price: number | null; reply: string | null; ai: boolean; items: AiCard[] };
export async function aiSearch(q: string): Promise<AiSearchResult | null> {
  try {
    const res = await fetch(`${apiBaseUrl()}/api/ai/search`, { method: 'POST', headers: headers(), body: JSON.stringify({ q, visitor_id: visitorId() }) });
    if (!res.ok) return null;
    return (await res.json()).data as AiSearchResult;
  } catch {
    return null;
  }
}
