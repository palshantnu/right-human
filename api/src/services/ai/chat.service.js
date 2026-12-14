/**
 * AI chat: one question → (tool calls) → streamed answer, through the OpenAI Responses API.
 * Every call is logged in ai_usage (tokens, estimated cost, latency). Nothing is stored at
 * OpenAI (store: false). User text is masked (phone, email, ID numbers) before it is sent or saved.
 */
import crypto from 'node:crypto';
import OpenAI from 'openai';
import { config } from '../../config/env.js';
import { AI, FEATURES, isFeature } from '../../config/ai.js';
import { AppError, ValidationError } from '../../utils/AppError.js';
import { first, insert, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { logger } from '../../utils/logger.js';
import { costOf, dailyLimit, maskPii, unavailableReason, usedToday } from './guard.js';
import { instructions } from './prompts.js';
import * as tools from './tools.js';

let client = null;
function openai() {
  if (!client) client = new OpenAI({ apiKey: config.ai.apiKey, timeout: AI.timeoutMs, maxRetries: 1 });
  return client;
}

const MESSAGES = {
  disabled: 'The AI assistant is not available right now. Please talk to our team.',
  budget: 'The AI assistant is resting for now. Please talk to our team.',
  limit: "You've reached today's AI question limit. Please talk to our team, or try again tomorrow.",
  login_required: 'Please log in so I can see your orders.',
  error: 'Sorry, something went wrong. Please try again, or talk to our team.',
};

export const hashIp = (ip) => (ip ? crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 32) : null);
const visitorOf = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(v) ? v : null);

/** Thread owned by this user / guest browser, or null. */
async function ownedConversation(publicId, { userId, visitorId }) {
  if (!publicId || !/^[a-f0-9]{32}$/.test(publicId)) return null;
  const c = await first('select * from `ai_conversations` where `public_id` = ?', [publicId]);
  if (!c) return null;
  if (c.user_id && c.user_id === userId) return c;
  if (!c.user_id && visitorId && c.visitor_id === visitorId) {
    // the guest logged in: the thread becomes theirs
    if (userId) await update('ai_conversations', { user_id: userId }, '`id` = ?', [c.id]);
    return { ...c, user_id: userId ?? null };
  }
  return null;
}

async function logUsage(row) {
  try {
    await insert('ai_usage', { ...row, model: config.ai.model || null, created_at: now() });
  } catch (err) {
    logger.warn('ai usage log failed', { error: err.message });
  }
}

/** Product cards to show under the answer: the ones the answer names, else the top search results. */
function pickCards(found, text) {
  const all = [...found.values()];
  const linked = all.filter((c) => text.includes(c.url));
  const named = linked.length ? linked : all.filter((c) => text.toLowerCase().includes(String(c.name).toLowerCase()));
  return (named.length ? named : all).slice(0, 4).map(({ summary, ...c }) => c);
}

/**
 * @param emit (event, data) => void — SSE writer: meta, status, delta, cards, done, error
 */
export async function chat({ feature = 'consultant', message, conversationId, user, visitorId, ip, channel = 'web', lang, context }, emit, signal) {
  if (!isFeature(feature)) throw new ValidationError({ feature: ['Unknown feature'] });
  const text = String(message ?? '').trim();
  if (!text) throw new ValidationError({ message: ['Type a question'] });
  if (text.length > AI.maxMessageChars) throw new ValidationError({ message: [`Keep it under ${AI.maxMessageChars} characters`] });

  const def = FEATURES[feature];
  const userId = user?.id ?? null;
  const vid = visitorOf(visitorId);
  const ipHash = hashIp(ip);
  const who = { user_id: userId, visitor_id: userId ? vid : vid ?? `ip:${ipHash}`, feature };
  const fail = (code) => emit('error', { code, message: MESSAGES[code], handoff: true });

  const reason = await unavailableReason(feature);
  if (reason) {
    await logUsage({ ...who, status: 'disabled', error: reason });
    return fail(reason);
  }
  if (def.loginRequired && !userId) return fail('login_required');
  if ((await usedToday({ userId, visitorId: vid, ipHash })) >= dailyLimit(userId)) {
    await logUsage({ ...who, status: 'limited' });
    return fail('limit');
  }

  // thread
  let conv = await ownedConversation(conversationId, { userId, visitorId: vid });
  if (!conv) {
    const publicId = crypto.randomBytes(16).toString('hex');
    const id = await insert('ai_conversations', {
      public_id: publicId,
      user_id: userId,
      visitor_id: vid,
      feature,
      channel: channel === 'app' ? 'app' : 'web',
      lang: typeof lang === 'string' ? lang.slice(0, 8) : null,
      title: maskPii(text).slice(0, 120),
      created_at: now(),
      last_message_at: now(),
    });
    conv = { id, public_id: publicId };
  }
  emit('meta', { conversation_id: conv.public_id });

  const history = (
    await select('select `role`, `content` from `ai_messages` where `conversation_id` = ? order by `id` desc limit ?', [conv.id, AI.historyMessages])
  ).reverse();
  const masked = maskPii(text);
  await insert('ai_messages', { conversation_id: conv.id, role: 'user', content: masked, created_at: now() });

  // page the chat was opened from (optional): product page → that product, category page → its name
  let page = null;
  if (context && typeof context === 'object') {
    const product = context.variant_id ? await tools.productBrief(context.variant_id) : null;
    if (product) page = { product };
    else if (typeof context.category === 'string' && context.category.trim()) page = { category: maskPii(context.category.trim()).slice(0, 80).replace(/["\n]/g, ' ') };
  }

  const ctx = { userId, feature };
  const totals = { input_tokens: 0, cached_tokens: 0, output_tokens: 0, reasoning_tokens: 0 };
  const used = new Set();
  const found = new Map();
  const started = Date.now();
  let answer = '';
  let input = [...history.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content ?? '' })), { role: 'user', content: masked }];

  try {
    for (let round = 0; round <= AI.maxToolRounds; round += 1) {
      const lastRound = round === AI.maxToolRounds;
      const stream = await openai().responses.create(
        {
          model: config.ai.model,
          instructions: instructions(feature, { lang, loggedIn: Boolean(userId), name: user?.name, page }),
          input,
          tools: lastRound ? [] : tools.definitions(def.tools),
          reasoning: { effort: def.effort || AI.defaultEffort },
          max_output_tokens: def.maxOutputTokens,
          store: false,
          include: ['reasoning.encrypted_content'],
          stream: true,
        },
        { signal },
      );
      let response = null;
      for await (const ev of stream) {
        if (ev.type === 'response.output_text.delta') {
          answer += ev.delta;
          emit('delta', { text: ev.delta });
        } else if (ev.type === 'response.output_item.added' && ev.item?.type === 'function_call') {
          emit('status', { tool: ev.item.name });
        } else if (ev.type === 'response.completed' || ev.type === 'response.incomplete') {
          response = ev.response;
        } else if (ev.type === 'response.failed' || ev.type === 'error') {
          throw new Error(ev.response?.error?.message || ev.message || 'OpenAI stream failed');
        }
      }
      if (!response) throw new Error('OpenAI stream ended without a response');
      const u = response.usage ?? {};
      totals.input_tokens += u.input_tokens ?? 0;
      totals.cached_tokens += u.input_tokens_details?.cached_tokens ?? 0;
      totals.output_tokens += u.output_tokens ?? 0;
      totals.reasoning_tokens += u.output_tokens_details?.reasoning_tokens ?? 0;

      const calls = (response.output ?? []).filter((o) => o.type === 'function_call');
      if (!calls.length) break;
      const outputs = [];
      for (const call of calls) {
        let args = {};
        try {
          args = JSON.parse(call.arguments || '{}');
        } catch {
          /* bad JSON from the model: run with no args */
        }
        used.add(call.name);
        const result = await tools.run(call.name, args, ctx, def.tools);
        for (const p of result?.products ?? []) found.set(p.variant_id, p);
        if (call.name === 'get_product' && result?.variant_id) found.set(result.variant_id, result);
        outputs.push({ type: 'function_call_output', call_id: call.call_id, output: JSON.stringify(result) });
      }
      input = [...input, ...response.output, ...outputs];
    }
  } catch (err) {
    const aborted = signal?.aborted;
    logger.warn('ai chat failed', { feature, error: String(err?.message ?? err).slice(0, 200), aborted });
    await logUsage({
      ...who,
      conversation_id: conv.id,
      ...totals,
      cost_usd: costOf(totals),
      latency_ms: Date.now() - started,
      status: 'error',
      error: String(aborted ? 'client closed' : err?.message ?? err).slice(0, 250),
    });
    if (answer) await insert('ai_messages', { conversation_id: conv.id, role: 'assistant', content: answer, tools: [...used].join(',') || null, created_at: now() });
    if (!aborted) fail('error');
    return;
  }

  if (!answer.trim()) {
    answer = MESSAGES.error;
    emit('delta', { text: answer });
  }
  const cards = feature === 'order' ? [] : pickCards(found, answer);
  if (cards.length) emit('cards', { items: cards });
  const messageId = await insert('ai_messages', {
    conversation_id: conv.id,
    role: 'assistant',
    content: answer,
    cards: cards.length ? JSON.stringify(cards) : null,
    tools: [...used].join(',') || null,
    created_at: now(),
  });
  await update('ai_conversations', { last_message_at: now(), message_count: (await first('select count(*) as n from `ai_messages` where `conversation_id` = ?', [conv.id])).n }, '`id` = ?', [conv.id]);
  await logUsage({ ...who, conversation_id: conv.id, message_id: messageId, ...totals, cost_usd: costOf(totals), latency_ms: Date.now() - started, status: 'ok' });
  emit('done', { message_id: messageId, conversation_id: conv.public_id });
}

/**
 * AI search (F2): turns a free-text search ("ice candy business under 50000") into keywords +
 * price range with one small model call, then runs the normal product search. Cached 10 minutes.
 */
const searchCache = new Map();
export async function search({ q, user, visitorId, ip }) {
  const text = String(q ?? '').trim().slice(0, 200);
  if (!text) throw new ValidationError({ q: ['Type what you are looking for'] });
  const key = text.toLowerCase();
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < 600_000) return hit.value;

  let parsed = { query: text, min_price: null, max_price: null, reply: null };
  const userId = user?.id ?? null;
  const vid = visitorOf(visitorId);
  const ipHash = hashIp(ip);
  const canUseAi = !(await unavailableReason('product_finder')) && (await usedToday({ userId, visitorId: vid, ipHash })) < dailyLimit(userId);
  if (canUseAi) {
    const started = Date.now();
    try {
      const r = await openai().responses.create({
        model: config.ai.model,
        instructions:
          'Turn a shopper\'s search for a small-business machine shop (ice candy, pouch/bottle filling, sealing, capping, water plant, ice cream, raw material) into catalogue keywords. Keywords: short English words as in product names. Prices in rupees; "50k" = 50000, "1 lakh" = 100000. reply: one short helpful line in the shopper\'s language.',
        input: maskPii(text),
        reasoning: { effort: 'low' },
        max_output_tokens: 400,
        store: false,
        text: {
          format: {
            type: 'json_schema',
            name: 'search',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                query: { type: 'string' },
                min_price: { type: ['number', 'null'] },
                max_price: { type: ['number', 'null'] },
                reply: { type: 'string' },
              },
              required: ['query', 'min_price', 'max_price', 'reply'],
              additionalProperties: false,
            },
          },
        },
      });
      parsed = { ...parsed, ...JSON.parse(r.output_text || '{}') };
      const u = r.usage ?? {};
      const t = { input_tokens: u.input_tokens ?? 0, cached_tokens: u.input_tokens_details?.cached_tokens ?? 0, output_tokens: u.output_tokens ?? 0, reasoning_tokens: u.output_tokens_details?.reasoning_tokens ?? 0 };
      await logUsage({ user_id: userId, visitor_id: userId ? vid : vid ?? `ip:${ipHash}`, feature: 'search', ...t, cost_usd: costOf(t), latency_ms: Date.now() - started, status: 'ok' });
    } catch (err) {
      logger.warn('ai search failed', { error: String(err?.message ?? err).slice(0, 200) });
    }
  }
  const result = await tools.searchProducts({ query: parsed.query, min_price: parsed.min_price ?? undefined, max_price: parsed.max_price ?? undefined, limit: 12 });
  let items = result.products;
  if (!items.length && parsed.query !== text) items = (await tools.searchProducts({ query: text, limit: 12 })).products;
  const value = {
    query: parsed.query,
    min_price: parsed.min_price,
    max_price: parsed.max_price,
    reply: parsed.reply || null,
    ai: canUseAi,
    items: items.map(({ summary, ...c }) => c),
  };
  searchCache.set(key, { at: Date.now(), value });
  if (searchCache.size > 500) searchCache.delete(searchCache.keys().next().value);
  return value;
}

/** 👍 / 👎 on an answer in the caller's own thread. */
export async function feedback({ conversationId, messageId, rating, comment, user, visitorId }) {
  const conv = await ownedConversation(conversationId, { userId: user?.id ?? null, visitorId: visitorOf(visitorId) });
  if (!conv) throw new AppError('Conversation not found', 404);
  const msg = await first("select `id` from `ai_messages` where `id` = ? and `conversation_id` = ? and `role` = 'assistant'", [Number(messageId) || 0, conv.id]);
  if (!msg) throw new AppError('Message not found', 404);
  const r = Number(rating) > 0 ? 1 : -1;
  const c = comment ? maskPii(String(comment).slice(0, 500)) : null;
  const old = await first('select `id` from `ai_feedback` where `message_id` = ?', [msg.id]);
  if (old) await update('ai_feedback', { rating: r, comment: c }, '`id` = ?', [old.id]);
  else await insert('ai_feedback', { message_id: msg.id, conversation_id: conv.id, rating: r, comment: c, created_at: now() });
  return { message: 'Thanks for the feedback' };
}

export async function conversations({ user, visitorId }) {
  const userId = user?.id ?? null;
  const vid = visitorOf(visitorId);
  if (!userId && !vid) return [];
  const rows = userId
    ? await select('select `public_id` as id, `feature`, `title`, `last_message_at` from `ai_conversations` where `user_id` = ? order by `last_message_at` desc limit 30', [userId])
    : await select('select `public_id` as id, `feature`, `title`, `last_message_at` from `ai_conversations` where `user_id` is null and `visitor_id` = ? order by `last_message_at` desc limit 30', [vid]);
  return rows;
}

export async function conversation({ id, user, visitorId }) {
  const conv = await ownedConversation(id, { userId: user?.id ?? null, visitorId: visitorOf(visitorId) });
  if (!conv) throw new AppError('Conversation not found', 404);
  const messages = await select(
    'select m.`id`, m.`role`, m.`content`, m.`cards`, m.`created_at`, f.`rating` from `ai_messages` m left join `ai_feedback` f on f.`message_id` = m.`id` where m.`conversation_id` = ? order by m.`id` asc limit 200',
    [conv.id],
  );
  return {
    id: conv.public_id,
    feature: conv.feature,
    messages: messages.map((m) => ({ ...m, cards: typeof m.cards === 'string' ? JSON.parse(m.cards) : m.cards })),
  };
}
