/**
 * Staff referral program (Dec 2026, tables from migrations/002):
 *
 *  1. A staff member (or admin) creates an invite link  →  https://righthuman.in/partner/join/{inviteCode}
 *  2. The person opens it and fills a short form        →  referral_partners row, status 0 (waiting)
 *     The inquiry shows for that staff member and the main admin (and in the admin bell).
 *  3. Admin / manager approves it and sets a commission %  →  partner gets a ref code and link
 *     https://righthuman.in/r/{refCode} (opens the app when installed, else the website)
 *  4. A NEW customer who logs in after opening that link is linked to the partner (referral_users)
 *  5. Every order of that customer becomes a commission row: pending → earned when the order is
 *     delivered / completed (u_order_status 3 or 5), cancelled when declined (4); admin marks earned ones paid.
 *  The partner sees all of this in "Refer & Earn" on the website and in the app — only partners see it.
 */
import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { AppError, ValidationError, forbidden } from '../utils/AppError.js';
import { first, insert, select, update } from '../utils/legacy/db.js';
import { now } from '../utils/legacy/php.js';

const SITE = config.websiteUrl; // new website (WEBSITE_URL; staging web.righthumanproduct.com, live righthuman.in)
export const inviteUrl = (code) => `${SITE}/partner/join/${code}`;
export const refUrl = (code) => `${SITE}/r/${code}`;
const PARTNER_STATUS = { 0: 'waiting', 1: 'approved', 2: 'rejected', 3: 'paused' };
const COMMISSION_STATUS = { 0: 'pending', 1: 'earned', 2: 'cancelled', 3: 'paid' };
const PHONE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function code(len, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') {
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}
async function uniqueCode(table, column, len) {
  for (let i = 0; i < 10; i += 1) {
    const c = code(len);
    if (!(await first(`select id from ${table} where ${column} = ?`, [c]))) return c;
  }
  throw new AppError('Could not create a code, try again.', 500);
}
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const maskPhone = (p) => (p ? `${String(p).slice(0, 2)}XXXXX${String(p).slice(-3)}` : '');
const money = (n) => Math.round(Number(n || 0) * 100) / 100;
const isManager = (who) => who.adminType === '1' || who.adminType === '5';

// ── invites (admin panel) ────────────────────────────────────────────────────

const CUSTOMER_WHERE = "u.id <> 1 and (u.type is null or u.type not in (1, 4, 5)) and u.deleted_at is null";

/** Customers to choose from when creating an invite (search by name or mobile). */
export async function searchUsers(q) {
  const term = str(q, 60);
  if (term.length < 2) return [];
  const like = `%${term}%`;
  const rows = await select(
    `select u.id, u.name, u.phone, u.email,
       (select p.status from referral_partners p where p.user_id = u.id and p.status in (0, 1, 3) order by p.id desc limit 1) as partner_status
     from users u where ${CUSTOMER_WHERE} and (u.name like ? or u.phone like ? or u.email like ?) order by u.id desc limit 20`,
    [like, like, like],
  );
  return rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone, email: r.email, partner: r.partner_status === null ? null : PARTNER_STATUS[r.partner_status] }));
}

/** A personal invite for one chosen customer: only they can use it, once. */
export async function createInvite(who, body) {
  const userId = Number(body?.user_id) || 0;
  if (!userId) throw new ValidationError({ user_id: ['Choose the customer this invite is for.'] });
  const user = await first(`select u.id, u.name, u.phone from users u where u.id = ? and ${CUSTOMER_WHERE}`, [userId]);
  if (!user) throw new ValidationError({ user_id: ['Customer not found.'] });
  if (!PHONE.test(String(user.phone ?? '').slice(-10))) throw new ValidationError({ user_id: ['This customer has no valid mobile number.'] });
  const partner = await first('select status from referral_partners where user_id = ? and status in (0, 1, 3) order by id desc', [userId]);
  if (partner) throw new ValidationError({ user_id: [Number(partner.status) === 0 ? 'This customer has already sent a request; approve it under Partners.' : 'This customer is already a partner.'] });
  // one open invite per customer: turn older unused ones off
  await update('referral_invites', { status: 0, updated_at: now() }, 'user_id = ? and used_at is null and status = 1', [userId]);
  const c = await uniqueCode('referral_invites', 'code', 8);
  const id = await insert('referral_invites', {
    code: c, staff_id: who.userId, user_id: userId, label: str(body?.label, 120) || null, status: 1, created_at: now(), updated_at: now(),
  });
  return { id, code: c, url: inviteUrl(c), user: { id: user.id, name: user.name, phone: user.phone } };
}

export async function listInvites(who) {
  const rows = await select(
    `select i.*, s.name as staff_name, u.name as user_name, u.phone as user_phone,
       (select count(*) from referral_partners p where p.invite_id = i.id) as applications
     from referral_invites i left join users s on s.id = i.staff_id left join users u on u.id = i.user_id
     ${isManager(who) ? '' : 'where i.staff_id = ?'} order by i.id desc limit 500`,
    isManager(who) ? [] : [who.userId],
  );
  return rows.map((r) => ({ ...r, url: inviteUrl(r.code), applications: Number(r.applications) }));
}

export async function setInviteStatus(who, id, status) {
  const inv = await first('select * from referral_invites where id = ?', [id]);
  if (!inv || (!isManager(who) && Number(inv.staff_id) !== Number(who.userId))) throw new AppError('Invite not found.', 404);
  await update('referral_invites', { status: Number(status) ? 1 : 0, updated_at: now() }, 'id = ?', [id]);
  return { message: Number(status) ? 'Invite link turned on' : 'Invite link turned off' };
}

// ── public: invite form ──────────────────────────────────────────────────────

export async function inviteInfo(inviteCode) {
  const inv = await first(
    `select i.id, i.status, i.used_at, s.name as staff_name, u.name as user_name, u.phone as user_phone
     from referral_invites i left join users s on s.id = i.staff_id left join users u on u.id = i.user_id where i.code = ?`,
    [String(inviteCode ?? '')],
  );
  if (!inv || Number(inv.status) !== 1) throw new AppError(inv?.used_at ? 'This invite has already been used. Our team will contact you soon.' : 'This invite link is not valid any more.', 404);
  return {
    valid: true,
    staff_name: inv.staff_name ? String(inv.staff_name).split(' ')[0] : null,
    // personal invite: greet the customer and pre-fill their name (mobile only partly, the link may be forwarded)
    name: inv.user_name || null,
    phone_hint: inv.user_phone ? `XXXXXX${String(inv.user_phone).slice(-4)}` : null,
  };
}

export async function apply(inviteCode, body) {
  const inv = await first('select * from referral_invites where code = ?', [String(inviteCode ?? '')]);
  if (!inv || Number(inv.status) !== 1) {
    throw new AppError(inv?.used_at ? 'This invite has already been used. Our team will contact you soon.' : 'This invite link is not valid any more.', 404);
  }
  const data = {
    name: str(body?.name, 120),
    phone: str(body?.phone, 15).replace(/\D/g, '').slice(-10),
    email: str(body?.email, 150) || null,
    city: str(body?.city, 120) || null,
    state: str(body?.state, 120) || null,
    occupation: str(body?.occupation, 150) || null,
    message: str(body?.message, 1000) || null,
  };
  const errors = {};
  if (data.name.length < 2) errors.name = ['Enter your full name.'];
  if (!PHONE.test(data.phone)) errors.phone = ['Enter a valid 10 digit mobile number.'];
  if (data.email && !EMAIL.test(data.email)) errors.email = ['Enter a valid email address.'];
  if (!data.city) errors.city = ['Enter your city.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);

  // personal invite: only the chosen customer's mobile number can use it
  let invitedUser = null;
  if (inv.user_id) {
    invitedUser = await first('select id, phone from users where id = ?', [inv.user_id]);
    if (invitedUser && String(invitedUser.phone ?? '').slice(-10) !== data.phone) {
      throw new ValidationError({ phone: ['This invite was sent to a different mobile number. Use the number Right Human has for you.'] });
    }
  }
  const existing = await first('select id, status from referral_partners where phone = ? and status in (0, 1, 3) order by id desc', [data.phone]);
  if (existing) {
    return {
      message: Number(existing.status) === 0 ? 'We already have your request. Our team will contact you soon.' : 'This mobile number is already a Right Human partner.',
    };
  }
  await insert('referral_partners', { ...data, invite_id: inv.id, staff_id: inv.staff_id, user_id: invitedUser?.id ?? null, status: 0, created_at: now(), updated_at: now() });
  if (inv.user_id) await update('referral_invites', { status: 0, used_at: now(), updated_at: now() }, 'id = ?', [inv.id]); // one use
  return { message: 'Thank you! Your request has been sent. Our team will contact you soon.' };
}

// ── partners (admin panel) ───────────────────────────────────────────────────

function partnerRow(r) {
  return {
    ...r,
    status_label: PARTNER_STATUS[r.status] ?? 'waiting',
    ref_url: r.ref_code ? refUrl(r.ref_code) : null,
    referred: Number(r.referred ?? 0),
    sales: money(r.sales),
    earned: money(r.earned),
    paid: money(r.paid),
    pending: money(r.pending),
  };
}

const PARTNER_SELECT = `select p.*, s.name as staff_name,
  (select count(*) from referral_users ru where ru.partner_id = p.id) as referred,
  (select coalesce(sum(c.order_amount),0) from referral_commissions c where c.partner_id = p.id and c.status in (0,1,3)) as sales,
  (select coalesce(sum(c.amount),0) from referral_commissions c where c.partner_id = p.id and c.status = 1) as earned,
  (select coalesce(sum(c.amount),0) from referral_commissions c where c.partner_id = p.id and c.status = 3) as paid,
  (select coalesce(sum(c.amount),0) from referral_commissions c where c.partner_id = p.id and c.status = 0) as pending
  from referral_partners p left join users s on s.id = p.staff_id`;

export async function listPartners(who, { status } = {}) {
  await syncCommissions();
  const where = [];
  const params = [];
  if (!isManager(who)) {
    where.push('p.staff_id = ?');
    params.push(who.userId);
  }
  if (['0', '1', '2', '3'].includes(String(status ?? ''))) {
    where.push('p.status = ?');
    params.push(Number(status));
  }
  const rows = await select(`${PARTNER_SELECT} ${where.length ? `where ${where.join(' and ')}` : ''} order by p.id desc limit 1000`, params);
  return rows.map(partnerRow);
}

async function partnerFor(who, id) {
  const p = await first(`${PARTNER_SELECT} where p.id = ?`, [id]);
  if (!p || (!isManager(who) && Number(p.staff_id) !== Number(who.userId))) throw new AppError('Partner not found.', 404);
  return p;
}

export async function partnerDetail(who, id) {
  await syncCommissions();
  const p = partnerRow(await partnerFor(who, id));
  const customers = await select(
    `select ru.user_id, ru.joined_at, ru.source, u.name, u.phone,
       (select count(*) from referral_commissions c where c.user_id = ru.user_id and c.partner_id = ru.partner_id and c.status <> 2) as orders,
       (select coalesce(sum(c.order_amount),0) from referral_commissions c where c.user_id = ru.user_id and c.partner_id = ru.partner_id and c.status <> 2) as spent
     from referral_users ru left join users u on u.id = ru.user_id where ru.partner_id = ? order by ru.id desc`,
    [id],
  );
  const commissions = await select(
    `select c.*, u.name as customer_name, u.phone as customer_phone from referral_commissions c left join users u on u.id = c.user_id
     where c.partner_id = ? order by c.id desc`,
    [id],
  );
  return {
    partner: p,
    customers: customers.map((c) => ({ ...c, orders: Number(c.orders), spent: money(c.spent) })),
    commissions: commissions.map((c) => ({ ...c, status_label: COMMISSION_STATUS[c.status], amount: money(c.amount), order_amount: money(c.order_amount) })),
  };
}

/** Find the partner's customer account by phone, or create one (same as an OTP sign-up). */
async function linkUser(phone, name, email) {
  let user = await first('select id, name, email from users where phone = ? and deleted_at is null order by id', [phone]);
  if (!user) {
    const ts = now();
    // users.email is NOT NULL in the old schema: leave it out when there is none (MySQL default, like OTP sign-up)
    const id = await insert('users', { phone, name, ...(email ? { email } : {}), status: 1, type: 0, created_at: ts, updated_at: ts });
    user = { id };
  } else if (!user.name && name) {
    await update('users', { name, updated_at: now() }, 'id = ?', [user.id]);
  }
  return user.id;
}

function percentOf(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || n > 50) throw new ValidationError({ commission_percent: ['Enter a commission between 0.1% and 50%.'] });
  return Math.round(n * 100) / 100;
}

export async function approve(who, id, body) {
  if (!isManager(who)) throw forbidden('Only the admin or a manager can approve partners.');
  const p = await partnerFor(who, id);
  if (Number(p.status) === 1) throw new AppError('This partner is already approved.', 422);
  const percent = percentOf(body?.commission_percent);
  // personal invite → the chosen customer; older requests → found / created by mobile number
  const userId = p.user_id ? Number(p.user_id) : await linkUser(p.phone, p.name, p.email);
  const other = await first('select id from referral_partners where user_id = ? and status in (1, 3) and id <> ?', [userId, id]);
  if (other) throw new AppError('This mobile number already has a partner account.', 422);
  const refCode = p.ref_code || (await uniqueCode('referral_partners', 'ref_code', 6));
  await update(
    'referral_partners',
    { status: 1, commission_percent: percent, user_id: userId, ref_code: refCode, approved_by: who.userId, approved_at: now(), admin_note: str(body?.note, 500) || p.admin_note, updated_at: now() },
    'id = ?',
    [id],
  );
  return { message: `Partner approved. Referral link: ${refUrl(refCode)}`, ref_url: refUrl(refCode) };
}

export async function setPartnerStatus(who, id, statusRaw, body = {}) {
  if (!isManager(who)) throw forbidden('Only the admin or a manager can change partners.');
  const p = await partnerFor(who, id);
  const status = Number(statusRaw);
  if (![2, 3, 1].includes(status)) throw new ValidationError({ status: ['Unknown status.'] });
  if (status === 1 && !p.ref_code) throw new AppError('Approve the partner first.', 422);
  await update('referral_partners', { status, admin_note: str(body.note, 500) || p.admin_note, updated_at: now() }, 'id = ?', [id]);
  return { message: { 1: 'Partner active again', 2: 'Request rejected', 3: 'Partner paused (the link stops adding new customers)' }[status] };
}

/** New % applies to orders placed from now on; existing commission rows keep their %. */
export async function setPercent(who, id, body) {
  if (!isManager(who)) throw forbidden('Only the admin or a manager can change the commission.');
  await partnerFor(who, id);
  await update('referral_partners', { commission_percent: percentOf(body?.commission_percent), updated_at: now() }, 'id = ?', [id]);
  return { message: 'Commission updated for new orders' };
}

export async function markPaid(who, body) {
  if (!isManager(who)) throw forbidden('Only the admin or a manager can record payouts.');
  const ids = (Array.isArray(body?.ids) ? body.ids : []).map(Number).filter(Boolean);
  if (!ids.length) throw new ValidationError({ ids: ['Choose at least one earned commission.'] });
  const rows = await select(`select id from referral_commissions where status = 1 and id in (${ids.map(() => '?').join(',')})`, ids);
  if (!rows.length) throw new AppError('Only earned (delivered) commissions can be marked paid.', 422);
  const ok = rows.map((r) => r.id);
  await update(
    'referral_commissions',
    { status: 3, paid_at: now(), paid_by: who.userId, payout_note: str(body?.note, 255) || null, updated_at: now() },
    `id in (${ok.map(() => '?').join(',')})`,
    ok,
  );
  return { message: `${ok.length} commission${ok.length === 1 ? '' : 's'} marked paid` };
}

// ── linking customers & commissions ──────────────────────────────────────────

export async function refInfo(refCode) {
  const p = await first('select id, name from referral_partners where ref_code = ? and status = 1', [String(refCode ?? '').toUpperCase()]);
  if (!p) throw new AppError('This referral link is not valid.', 404);
  return { valid: true, partner_name: String(p.name).split(' ')[0] };
}

// ── tracking: anonymous visits, attribution window, first-touch ─────────────

const VISITOR = /^[A-Za-z0-9_-]{8,64}$/;
const SOURCES = new Set(['web', 'app', 'install', 'manual']);
const DEFAULT_DAYS = 30;

export async function getSettings() {
  const rows = await select('select name, value from referral_settings');
  const map = Object.fromEntries(rows.map((r) => [r.name, r.value]));
  const days = Number(map.attribution_days);
  return { attribution_days: Number.isInteger(days) && days > 0 ? days : DEFAULT_DAYS };
}

export async function saveSettings(who, body) {
  if (!isManager(who)) throw forbidden('Only the admin or a manager can change referral settings.');
  const days = Number(body?.attribution_days);
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new ValidationError({ attribution_days: ['Enter a number of days between 1 and 365.'] });
  await select(
    'insert into referral_settings (name, value, updated_at) values (?, ?, ?) on duplicate key update value = values(value), updated_at = values(updated_at)',
    ['attribution_days', String(days), now()],
  );
  return { message: `Referrals are now remembered for ${days} days` };
}

const ipHash = (ip) => (ip ? crypto.createHash('sha256').update(`rh:${ip}`).digest('hex') : null);

/**
 * A visitor opened a partner link (or the app read the code from the Play Store install, or the customer typed a
 * code). One row per visitor + partner; repeat opens add to `hits`. Returns what the page needs to greet them.
 */
export async function recordVisit({ code, visitorId, source, ip, userAgent }) {
  const codeStr = String(code ?? '').trim().toUpperCase();
  const p = /^[A-Z0-9]{4,32}$/.test(codeStr) ? await first('select id, name from referral_partners where ref_code = ? and status = 1', [codeStr]) : null;
  if (!p) throw new AppError('This referral link is not valid.', 404);
  const { attribution_days } = await getSettings();
  const out = { valid: true, partner_name: String(p.name).split(' ')[0], attribution_days };
  if (!VISITOR.test(String(visitorId ?? ''))) return out; // old clients: greet only
  const ts = now();
  await select(
    `insert into referral_visits (visitor_id, partner_id, source, hits, ip_hash, user_agent, first_seen, last_seen)
     values (?, ?, ?, 1, ?, ?, ?, ?)
     on duplicate key update hits = hits + 1, last_seen = values(last_seen), ip_hash = values(ip_hash), user_agent = values(user_agent)`,
    [visitorId, p.id, SOURCES.has(source) ? source : 'web', ipHash(ip), String(userAgent ?? '').slice(0, 255) || null, ts, ts],
  );
  return out;
}

/**
 * Called after a successful OTP login. Picks the partner for a NEW customer:
 *   1. first-touch: the earliest partner link this visitor opened within the attribution window
 *   2. else the code sent with the login (saved link / Play Store install / typed partner code)
 * The latest link opened is kept as last-touch, for reports only. Links only customers who are not linked yet,
 * have no orders yet and are not partners themselves. Never throws (login must not fail because of a referral).
 */
export async function attribute(userId, refCode, source = 'web', visitorId = null) {
  try {
    if (!userId) return false;
    const vid = VISITOR.test(String(visitorId ?? '')) ? String(visitorId) : null;
    const codeStr = String(refCode ?? '').trim().toUpperCase();
    // remember who this visitor is, even when they cannot be linked (reports: registered)
    if (vid) await update('referral_visits', { user_id: userId }, 'visitor_id = ? and user_id is null', [vid]);

    if (await first('select id from referral_users where user_id = ?', [userId])) return false;
    if (await first('select id from orders where user_id = ?', [userId])) return false;
    if (await first('select id from referral_partners where user_id = ? and status in (1, 3)', [userId])) return false; // partners can't be referred

    const { attribution_days } = await getSettings();
    const since = now(-attribution_days * 1440);
    const visits = vid
      ? await select(
          `select v.id, v.partner_id, v.source, v.first_seen, v.last_seen from referral_visits v
           join referral_partners p on p.id = v.partner_id and p.status = 1 and (p.user_id is null or p.user_id <> ?)
           where v.visitor_id = ? and v.first_seen >= ? order by v.first_seen asc, v.id asc`,
          [userId, vid, since],
        )
      : [];
    let partnerId = null;
    let visitId = null;
    let via = 'link';
    if (visits.length) {
      partnerId = visits[0].partner_id;
      visitId = visits[0].id;
      via = visits[0].source === 'install' ? 'install' : visits[0].source === 'manual' ? 'manual' : 'link';
    } else if (/^[A-Z0-9]{4,32}$/.test(codeStr)) {
      const p = await first('select id, user_id from referral_partners where ref_code = ? and status = 1', [codeStr]);
      if (p && Number(p.user_id) !== Number(userId)) partnerId = p.id;
      if (source === 'manual') via = 'manual';
    }
    if (!partnerId) return false;
    // last-touch: latest link opened (same second → the later row)
    const last = visits.length ? [...visits].sort((a, b) => String(b.last_seen).localeCompare(String(a.last_seen)) || b.id - a.id)[0].partner_id : partnerId;
    await insert('referral_users', {
      user_id: userId, partner_id: partnerId, source: source === 'web' ? 'web' : 'app', via, visit_id: visitId, last_partner_id: last, joined_at: now(),
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Admin report per partner for a date range (by first visit / join date):
 * clicks, unique visitors, registered, pending (inside the window, not logged in yet), expired, conversion,
 * customers joined, orders, sales and commission. Staff see only their own partners.
 */
export async function report(who, query = {}) {
  await syncCommissions();
  const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? String(v) : null);
  const to = day(query.to) ?? now().slice(0, 10);
  const from = day(query.from) ?? now(-29 * 1440).slice(0, 10);
  const { attribution_days } = await getSettings();
  const cutoff = now(-attribution_days * 1440);
  const range = [`${from} 00:00:00`, `${to} 23:59:59`];
  const scope = isManager(who) ? '' : 'and p.staff_id = ?';
  const scopeArgs = isManager(who) ? [] : [who.userId];
  const rows = await select(
    `select p.id, p.name, p.phone, p.ref_code, p.status, p.commission_percent, s.name as staff_name,
       (select coalesce(sum(v.hits),0) from referral_visits v where v.partner_id = p.id and v.first_seen between ? and ?) as clicks,
       (select count(*) from referral_visits v where v.partner_id = p.id and v.first_seen between ? and ?) as visitors,
       (select count(*) from referral_visits v where v.partner_id = p.id and v.first_seen between ? and ? and v.user_id is not null) as registered,
       (select count(*) from referral_visits v where v.partner_id = p.id and v.first_seen between ? and ? and v.user_id is null and v.first_seen >= ?) as pending,
       (select count(*) from referral_visits v where v.partner_id = p.id and v.first_seen between ? and ? and v.user_id is null and v.first_seen < ?) as expired,
       (select count(*) from referral_users ru where ru.partner_id = p.id and ru.joined_at between ? and ?) as joined,
       (select count(*) from referral_users ru where ru.last_partner_id = p.id and ru.partner_id <> p.id and ru.joined_at between ? and ?) as lost_to_first_touch,
       (select count(*) from referral_commissions c where c.partner_id = p.id and c.status <> 2 and c.created_at between ? and ?) as orders,
       (select coalesce(sum(c.order_amount),0) from referral_commissions c where c.partner_id = p.id and c.status <> 2 and c.created_at between ? and ?) as sales,
       (select coalesce(sum(c.amount),0) from referral_commissions c where c.partner_id = p.id and c.status = 0 and c.created_at between ? and ?) as c_pending,
       (select coalesce(sum(c.amount),0) from referral_commissions c where c.partner_id = p.id and c.status = 1 and c.created_at between ? and ?) as c_earned,
       (select coalesce(sum(c.amount),0) from referral_commissions c where c.partner_id = p.id and c.status = 3 and c.created_at between ? and ?) as c_paid
     from referral_partners p left join users s on s.id = p.staff_id
     where p.status in (1, 3) ${scope} order by p.id desc`,
    [...range, ...range, ...range, ...range, cutoff, ...range, cutoff, ...range, ...range, ...range, ...range, ...range, ...range, ...range, ...scopeArgs],
  );
  const partners = rows.map((r) => {
    const n = (k) => Number(r[k] ?? 0);
    return {
      id: r.id, name: r.name, phone: r.phone, ref_code: r.ref_code, status: r.status, staff_name: r.staff_name,
      commission_percent: r.commission_percent === null ? null : Number(r.commission_percent),
      clicks: n('clicks'), visitors: n('visitors'), registered: n('registered'), pending: n('pending'), expired: n('expired'),
      conversion: n('visitors') ? Math.round((n('registered') / n('visitors')) * 1000) / 10 : 0,
      joined: n('joined'), lost_to_first_touch: n('lost_to_first_touch'), orders: n('orders'),
      sales: money(r.sales), commission: { pending: money(r.c_pending), earned: money(r.c_earned), paid: money(r.c_paid) },
    };
  });
  const sum = (k) => partners.reduce((a, p) => a + p[k], 0);
  const totals = {
    clicks: sum('clicks'), visitors: sum('visitors'), registered: sum('registered'), pending: sum('pending'), expired: sum('expired'),
    joined: sum('joined'), orders: sum('orders'), sales: money(sum('sales')),
    commission: ['pending', 'earned', 'paid'].reduce((o, k) => ({ ...o, [k]: money(partners.reduce((a, p) => a + p.commission[k], 0)) }), {}),
  };
  totals.conversion = totals.visitors ? Math.round((totals.registered / totals.visitors) * 1000) / 10 : 0;
  return { from, to, attribution_days, totals, partners };
}

/** Creates / updates commission rows from the orders of referred customers. Cheap: referred customers only. */
export async function syncCommissions() {
  const orders = await select(
    `select o.id, o.order_number, o.grand_total, o.u_order_status, o.user_id, ru.partner_id, p.commission_percent
     from referral_users ru
     join orders o on o.user_id = ru.user_id and o.created_at >= ru.joined_at
     join referral_partners p on p.id = ru.partner_id`,
  );
  if (!orders.length) return;
  const existing = new Map((await select('select order_id, status from referral_commissions')).map((r) => [Number(r.order_id), Number(r.status)]));
  const ts = now();
  for (const o of orders) {
    const s = Number(o.u_order_status);
    const status = s === 3 || s === 5 ? 1 : s === 4 ? 2 : 0;
    const prev = existing.get(Number(o.id));
    if (prev === undefined) {
      const percent = Number(o.commission_percent || 0);
      const amount = money((Number(o.grand_total || 0) * percent) / 100);
      await insert('referral_commissions', {
        partner_id: o.partner_id,
        order_id: o.id,
        user_id: o.user_id,
        order_number: o.order_number,
        order_amount: money(o.grand_total),
        percent,
        amount,
        status,
        created_at: ts,
        updated_at: ts,
      }).catch(() => {}); // another request inserted it at the same moment
    } else if (prev !== 3 && prev !== status) {
      await update('referral_commissions', { status, order_amount: money(o.grand_total), updated_at: ts }, 'order_id = ? and status <> 3', [o.id]);
    }
  }
}

// ── the partner's own view (website account / app) ──────────────────────────

/** null for normal customers: the "Refer & Earn" option is shown only to partners. */
export async function myReferral(userId) {
  const p = await first('select * from referral_partners where user_id = ? and status in (1, 3) order by id desc', [userId]);
  if (!p) return null;
  await syncCommissions();
  const sum = async (status) =>
    money((await first('select coalesce(sum(amount),0) as n from referral_commissions where partner_id = ? and status = ?', [p.id, status])).n);
  const [customers, commissions, earned, paid, pending] = await Promise.all([
    select(
      `select ru.user_id, ru.joined_at, u.name, u.phone,
         (select count(*) from referral_commissions c where c.user_id = ru.user_id and c.partner_id = ru.partner_id and c.status <> 2) as orders,
         (select coalesce(sum(c.order_amount),0) from referral_commissions c where c.user_id = ru.user_id and c.partner_id = ru.partner_id and c.status <> 2) as spent
       from referral_users ru left join users u on u.id = ru.user_id where ru.partner_id = ? order by ru.id desc limit 500`,
      [p.id],
    ),
    select(
      `select c.id, c.order_number, c.order_amount, c.percent, c.amount, c.status, c.created_at, c.paid_at, u.name
       from referral_commissions c left join users u on u.id = c.user_id where c.partner_id = ? order by c.id desc limit 500`,
      [p.id],
    ),
    sum(1),
    sum(3),
    sum(0),
  ]);
  return {
    name: p.name,
    active: Number(p.status) === 1,
    commission_percent: Number(p.commission_percent),
    ref_code: p.ref_code,
    ref_url: refUrl(p.ref_code),
    totals: {
      customers: customers.length,
      purchases: money(customers.reduce((s, c) => s + Number(c.spent), 0)),
      earned,
      paid,
      pending,
    },
    customers: customers.map((c) => ({ name: c.name || 'Customer', phone: maskPhone(c.phone), joined_at: c.joined_at, orders: Number(c.orders), spent: money(c.spent) })),
    commissions: commissions.map((c) => ({ ...c, order_amount: money(c.order_amount), amount: money(c.amount), status_label: COMMISSION_STATUS[c.status] })),
  };
}
