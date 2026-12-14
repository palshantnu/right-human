/**
 * AI assistant: /api/ai/*. Works for guests and logged-in customers (Authorization: Bearer
 * <token> from the website or the app, optional). The OpenAI key never leaves the server.
 *   GET  /status                 → which AI features are on (clients hide the button when off)
 *   POST /chat                   → Server-Sent Events: meta, status, delta, cards, done | error
 *   POST /search                 → AI product search (keywords + price from free text)
 *   POST /feedback               → 👍 / 👎 on an answer
 *   GET  /conversations[/:id]    → the caller's own threads
 */
import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { authenticate } from '../middlewares/auth.js';
import * as ai from '../services/ai/chat.service.js';
import { status } from '../services/ai/guard.js';
import { purgeOld } from '../services/ai/admin.service.js';
import { logger } from '../utils/logger.js';
import { success } from '../utils/response.js';

const router = Router();

/** Sets req.user when a valid token is sent; guests continue without one. */
async function optionalAuth(req, res, next) {
  if (!req.get('authorization')) return next();
  try {
    await authenticate(req, res, () => {});
  } catch {
    req.user = undefined;
  }
  return next();
}

const limited = (_req, res) => res.status(429).json({ message: 'Too many questions. Please wait a minute, or talk to our team.' });
// per IP, on top of the daily per-person limits (stops a guest from resetting their browser id)
const chatLimiter = rateLimit({ windowMs: 60_000, limit: 12, keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''), handler: limited });
const hourLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 120, keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''), handler: limited });
const searchLimiter = rateLimit({ windowMs: 60_000, limit: 30, keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''), handler: limited });

const visitor = (req) => req.body?.visitor_id ?? req.query?.visitor_id ?? req.get('x-visitor-id');

router.get('/status', async (_req, res) => success(res, await status()));

router.post('/chat', chatLimiter, hourLimiter, optionalAuth, async (req, res) => {
  const body = req.body ?? {};
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // nginx: send each chunk at once
  });
  res.flushHeaders();
  const abort = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abort.abort();
  });
  const emit = (event, data) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    res.flush?.(); // compression middleware buffers otherwise
  };
  try {
    await ai.chat(
      {
        feature: body.feature,
        message: body.message,
        conversationId: body.conversation_id,
        user: req.user,
        visitorId: visitor(req),
        ip: req.ip,
        channel: body.channel,
        lang: body.lang,
        context: body.context, // optional { variant_id } or { category } of the page the chat was opened from
      },
      emit,
      abort.signal,
    );
  } catch (err) {
    const fields = err?.errors ? Object.values(err.errors).flat()[0] : null;
    emit('error', { code: err?.statusCode === 422 ? 'invalid' : 'error', message: fields || 'Sorry, something went wrong. Please try again, or talk to our team.', handoff: err?.statusCode !== 422 });
    if (err?.statusCode !== 422) logger.warn('ai chat route failed', { error: String(err?.message ?? err).slice(0, 200) });
  }
  res.end();
});

router.post('/search', searchLimiter, optionalAuth, async (req, res) =>
  success(res, await ai.search({ q: req.body?.q, user: req.user, visitorId: visitor(req), ip: req.ip })),
);

router.post('/feedback', searchLimiter, optionalAuth, async (req, res) => {
  const b = req.body ?? {};
  const out = await ai.feedback({ conversationId: b.conversation_id, messageId: b.message_id, rating: b.rating, comment: b.comment, user: req.user, visitorId: visitor(req) });
  return success(res, null, out.message);
});

router.get('/conversations', optionalAuth, async (req, res) => success(res, await ai.conversations({ user: req.user, visitorId: visitor(req) })));
router.get('/conversations/:id', optionalAuth, async (req, res) =>
  success(res, await ai.conversation({ id: req.params.id, user: req.user, visitorId: visitor(req) })),
);

// Old chat logs are deleted after AI_LOG_RETENTION_DAYS (checked every 12 hours).
const purge = () => purgeOld().catch((err) => logger.warn('ai purge failed', { error: err.message }));
setTimeout(purge, 60_000).unref();
setInterval(purge, 12 * 60 * 60_000).unref();

export default router;
