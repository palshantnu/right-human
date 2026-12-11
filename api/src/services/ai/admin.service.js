/** Admin: AI settings, usage / cost analytics, conversation review, feedback. */
import { config } from '../../config/env.js';
import { FEATURES } from '../../config/ai.js';
import { AppError, ValidationError, forbidden } from '../../utils/AppError.js';
import { first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { clearSettingsCache, monthCost, settings } from './guard.js';

const isManager = (who) => [1, 5].includes(Number(who.adminType));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function getSettings() {
  const s = await settings({ fresh: true });
  const cost = await monthCost();
  return {
    enabled: s.enabled !== '0',
    features: Object.fromEntries(Object.entries(FEATURES).map(([k, f]) => [k, { label: f.label, on: s[`feature_${k}`] !== '0', login_required: f.loginRequired }])),
    notice: s.notice ?? '',
    server: {
      configured: Boolean(config.ai.apiKey && config.ai.model),
      env_enabled: config.ai.enabled,
      model: config.ai.model || null,
      guest_daily_messages: config.ai.guestDailyMessages,
      user_daily_messages: config.ai.userDailyMessages,
      monthly_budget_usd: config.ai.monthlyBudgetUsd,
      log_retention_days: config.ai.logRetentionDays,
    },
    month_cost_usd: Number(cost.toFixed(4)),
  };
}

async function put(name, value, who) {
  const old = await first('select `name` from `ai_settings` where `name` = ?', [name]);
  if (old) await update('ai_settings', { value, updated_by: who.userId, updated_at: now() }, '`name` = ?', [name]);
  else await insert('ai_settings', { name, value, updated_by: who.userId, updated_at: now() });
}

export async function saveSettings(who, body = {}) {
  if (!isManager(who)) throw forbidden('Only a manager can change AI settings');
  if (body.enabled !== undefined) await put('enabled', body.enabled ? '1' : '0', who);
  for (const k of Object.keys(FEATURES)) {
    if (body.features?.[k] !== undefined) await put(`feature_${k}`, body.features[k] ? '1' : '0', who);
  }
  if (body.notice !== undefined) {
    const n = String(body.notice ?? '').trim();
    if (n.length > 300) throw new ValidationError({ notice: ['Keep the notice under 300 characters'] });
    await put('notice', n, who);
  }
  clearSettingsCache();
  return { message: 'AI settings saved' };
}

function range(q) {
  const to = DATE.test(q.to ?? '') ? q.to : now().slice(0, 10);
  const from = DATE.test(q.from ?? '') ? q.from : new Date(Date.parse(`${to}T00:00:00Z`) - 29 * 86400_000).toISOString().slice(0, 10);
  return { from, to, params: [`${from} 00:00:00`, `${to} 23:59:59`] };
}

export async function usage(query = {}) {
  const { from, to, params } = range(query);
  const where = '`created_at` between ? and ?';
  const totals = await first(
    `select count(*) as calls, sum(status = 'ok') as ok, sum(status = 'error') as errors, sum(status = 'limited') as limited, sum(status = 'disabled') as blocked, coalesce(sum(input_tokens),0) as input_tokens, coalesce(sum(cached_tokens),0) as cached_tokens, coalesce(sum(output_tokens),0) as output_tokens, coalesce(sum(cost_usd),0) as cost_usd, coalesce(avg(case when status = 'ok' then latency_ms end),0) as avg_latency_ms, count(distinct coalesce(concat('u', user_id), visitor_id)) as people from \`ai_usage\` where ${where}`,
    params,
  );
  const byDay = await select(
    `select date(created_at) as day, count(*) as calls, coalesce(sum(cost_usd),0) as cost_usd from \`ai_usage\` where ${where} and status in ('ok','error') group by date(created_at) order by day`,
    params,
  );
  const byFeature = await select(
    `select feature, count(*) as calls, sum(status = 'error') as errors, coalesce(sum(cost_usd),0) as cost_usd from \`ai_usage\` where ${where} group by feature order by calls desc`,
    params,
  );
  const fb = await first(
    'select sum(rating = 1) as up, sum(rating = -1) as down from `ai_feedback` where `created_at` between ? and ?',
    params,
  );
  const n = (v) => Number(v ?? 0);
  return {
    from,
    to,
    totals: {
      calls: n(totals.calls),
      ok: n(totals.ok),
      errors: n(totals.errors),
      limited: n(totals.limited),
      blocked: n(totals.blocked),
      input_tokens: n(totals.input_tokens),
      cached_tokens: n(totals.cached_tokens),
      output_tokens: n(totals.output_tokens),
      cost_usd: Number(n(totals.cost_usd).toFixed(4)),
      avg_latency_ms: Math.round(n(totals.avg_latency_ms)),
      people: n(totals.people),
      thumbs_up: n(fb?.up),
      thumbs_down: n(fb?.down),
    },
    by_day: byDay.map((d) => ({ day: typeof d.day === 'string' ? d.day : new Date(d.day).toISOString().slice(0, 10), calls: n(d.calls), cost_usd: Number(n(d.cost_usd).toFixed(4)) })),
    by_feature: byFeature.map((f) => ({ feature: f.feature, calls: n(f.calls), errors: n(f.errors), cost_usd: Number(n(f.cost_usd).toFixed(4)) })),
    month_cost_usd: Number((await monthCost()).toFixed(4)),
    monthly_budget_usd: config.ai.monthlyBudgetUsd,
  };
}

export async function conversations(query = {}) {
  const { from, to, params } = range(query);
  const where = ['c.`last_message_at` between ? and ?'];
  if (FEATURES[query.feature]) {
    where.push('c.`feature` = ?');
    params.push(query.feature);
  }
  if (query.rating === 'down') where.push("exists (select 1 from `ai_feedback` f where f.`conversation_id` = c.`id` and f.`rating` = -1)");
  const rows = await select(
    `select c.\`id\`, c.\`feature\`, c.\`channel\`, c.\`title\`, c.\`message_count\`, c.\`created_at\`, c.\`last_message_at\`, c.\`user_id\`, u.\`name\` as user_name, (select sum(f.rating = 1) from \`ai_feedback\` f where f.conversation_id = c.id) as up, (select sum(f.rating = -1) from \`ai_feedback\` f where f.conversation_id = c.id) as down from \`ai_conversations\` c left join \`users\` u on u.\`id\` = c.\`user_id\` where ${where.join(' and ')} order by c.\`last_message_at\` desc limit 300`,
    params,
  );
  return { from, to, items: rows.map((r) => ({ ...r, up: Number(r.up ?? 0), down: Number(r.down ?? 0) })) };
}

export async function conversation(id) {
  const c = await first('select c.*, u.`name` as user_name from `ai_conversations` c left join `users` u on u.`id` = c.`user_id` where c.`id` = ?', [Number(id) || 0]);
  if (!c) throw new AppError('Conversation not found', 404);
  const messages = await select(
    'select m.`id`, m.`role`, m.`content`, m.`cards`, m.`tools`, m.`created_at`, f.`rating`, f.`comment` from `ai_messages` m left join `ai_feedback` f on f.`message_id` = m.`id` where m.`conversation_id` = ? order by m.`id`',
    [c.id],
  );
  const { visitor_id, ...rest } = c;
  return { ...rest, guest: !c.user_id, messages: messages.map((m) => ({ ...m, cards: typeof m.cards === 'string' ? JSON.parse(m.cards) : m.cards })) };
}

/** Delete chat logs older than AI_LOG_RETENTION_DAYS (run daily from the server). */
export async function purgeOld() {
  const days = Math.max(7, config.ai.logRetentionDays);
  const before = now(-days * 24 * 60);
  const old = await select('select `id` from `ai_conversations` where `last_message_at` < ? limit 5000', [before]);
  for (const { id } of old) {
    await remove('ai_messages', '`conversation_id` = ?', [id]);
    await remove('ai_feedback', '`conversation_id` = ?', [id]);
    await remove('ai_conversations', '`id` = ?', [id]);
  }
  await remove('ai_usage', '`created_at` < ?', [before]);
  return { removed_conversations: old.length };
}
