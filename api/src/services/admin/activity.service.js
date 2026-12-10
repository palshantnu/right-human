/**
 * Admin notifications ("bell"):
 *  - every successful change made in the admin panel is written to `admin_activities` by recordAdminActivity()
 *    (mounted once on the admin router, so no handler has to remember it)
 *  - customer events are read from their own tables: new orders, new support tickets, new customers,
 *    reviews waiting for approval
 * The feed merges both, newest first. Read/unread is kept per browser (last seen time), so no extra table.
 */
import { insert, select } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { logger } from '../../utils/logger.js';

/** /api/admin/<section>/... → what the change was about, for the title and the link */
const SECTIONS = {
  orders: ['order', 'Order', (id) => (id ? `/orders/${id}` : '/orders')],
  'order-details': ['order', 'Order tracking', () => '/orders'],
  tickets: ['ticket', 'Ticket', () => '/tickets'],
  products: ['product', 'Product', (id) => (id ? `/product/${id}/edit` : '/product')],
  categories: ['category', 'Category', () => '/section/product'],
  'category-items': ['category', 'Category option', () => '/section/product'],
  customers: ['customer', 'Customer', () => '/customers'],
  employees: ['staff', 'Employee', () => '/employee'],
  'role-permissions': ['staff', 'Role permission', () => '/role-permission'],
  settings: ['settings', 'Settings', () => '/'],
  pos: ['order', 'POS bill', () => '/pos/list'],
  stock: ['product', 'Stock', () => '/pos/stock'],
  referrals: ['referral', 'Referral', () => '/referrals'],
  'editor-image': null, // uploads for the text editor are not worth a notification
};
const RESOURCE_SECTIONS = {
  faqs: ['content', 'FAQ', '/g-s/faqs'],
  'website-sliders': ['content', 'Website slider', '/g-s/website-slider'],
  gallery: ['content', 'Gallery video', '/gallery'],
  'section-categories': ['category', 'Section', '/section/product'],
  notifications: ['notification', 'App notification', '/notification'],
  banks: ['settings', 'Bank / UPI', '/pos/bank'],
  blogs: ['blog', 'Blog post', '/blogs'],
  reviews: ['review', 'Review', '/reviews'],
};
const ACTIONS = { POST: 'created', PUT: 'updated', PATCH: 'updated', DELETE: 'deleted' };

function describe(req, body) {
  const parts = req.path.split('/').filter(Boolean); // e.g. ['orders','12','process'] or ['r','faqs','3','status']
  let type;
  let label;
  let link;
  let id;
  if (parts[0] === 'r') {
    const r = RESOURCE_SECTIONS[parts[1]];
    if (!r) return null;
    [type, label, link] = r;
    id = parts[2];
  } else {
    const s = SECTIONS[parts[0]];
    if (s === null) return null;
    if (!s) return null;
    [type, label] = s;
    id = /^\d+$/.test(parts[1] ?? '') ? parts[1] : body?.data?.id;
    link = s[2](id);
  }
  let action = ACTIONS[req.method] ?? 'updated';
  if (req.method === 'POST' && parts.length >= 2 && /^\d+$/.test(parts[parts[0] === 'r' ? 2 : 1] ?? '')) action = 'updated';
  if (parts.includes('status')) action = 'status';
  if (parts.includes('process')) action = 'status';
  const message = typeof body?.message === 'string' && body.message.trim() ? body.message.trim() : `${label} ${action}`;
  // "Review added" is clear on its own; "Status updated successfully!" needs the section name in front
  const firstWord = label.split(' ')[0].toLowerCase();
  const base = message.toLowerCase().includes(firstWord) ? message : `${label}: ${message}`;
  const title = `${base}${id ? ` (#${id})` : ''}`.slice(0, 250);
  return { type, action, title, link };
}

/** Express middleware for /api/admin: after a successful write, store one activity row. */
export function recordAdminActivity(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 400 && req.user) {
      const info = describe(req, body);
      if (info) {
        insert('admin_activities', {
          ...info,
          actor_id: req.user.id,
          actor_name: req.user.get?.('name') ?? null,
          created_at: now(),
        }).catch((err) => logger.warn(`activity log failed: ${err.message}`));
      }
    }
    return json(body);
  };
  next();
}

/**
 * Feed for the bell, newest first.
 * who: { adminType, userId, permissions } — staff (type 4) see their own actions and only sections they may open.
 */
export async function feed({ adminType, userId, permissions }, { limit = 30 } = {}) {
  const n = Math.min(100, Math.max(5, Number(limit) || 30));
  const can = (k) => Boolean(permissions?.[k]);
  const isStaff = adminType === '4';
  const jobs = [];

  jobs.push(
    select(
      `select id, type, action, title, link, actor_name, created_at from admin_activities
       ${isStaff ? 'where actor_id = ?' : ''} order by id desc limit ?`,
      isStaff ? [userId, n] : [n],
    ).then((rows) => rows.map((r) => ({ key: `a${r.id}`, kind: r.type, title: r.title, by: r.actor_name, link: r.link, at: r.created_at }))),
  );
  if (can('order') || can('possale')) {
    jobs.push(
      select(
        `select o.id, o.order_number, o.grand_total, o.payment_type, o.created_at, u.name, u.phone, s.name as staff_name
         from orders o left join users u on u.id = o.user_id left join users s on s.id = o.staff_id
         ${isStaff ? 'where o.staff_id = ?' : ''} order by o.id desc limit ?`,
        isStaff ? [String(userId), n] : [n],
      ).then((rows) =>
        rows.map((o) => ({
          key: `o${o.id}`,
          kind: 'new-order',
          title: `New order #${o.order_number} · ₹${Number(o.grand_total ?? 0).toLocaleString('en-IN')} · ${o.payment_type ?? ''}`.trim(),
          by: o.staff_name ? `${o.name || o.phone || 'Customer'} (via ${o.staff_name})` : o.name || o.phone || 'Customer',
          link: `/orders/${o.id}`,
          at: o.created_at,
        })),
      ),
    );
  }
  jobs.push(
    select(
      `select id, name, order_number, subject, created_at from support_tickets
       ${isStaff ? 'where assigned_to = ?' : ''} order by id desc limit ?`,
      isStaff ? [String(userId), n] : [n],
    ).then((rows) =>
      rows.map((t) => ({ key: `t${t.id}`, kind: 'new-ticket', title: `New support ticket${t.order_number ? ` (order ${t.order_number})` : ''}`, by: t.name, link: '/tickets', at: t.created_at })),
    ),
  );
  if (can('customer') && !isStaff) {
    jobs.push(
      select('select id, name, phone, created_at from users where (type is null or type = 0) and created_at is not null order by id desc limit ?', [n]).then((rows) =>
        rows.map((u) => ({ key: `u${u.id}`, kind: 'new-customer', title: 'New customer signed up', by: u.name || u.phone, link: '/customers', at: u.created_at })),
      ),
    );
  }
  jobs.push(
    select(
      `select id, name, city, created_at from referral_partners where status = 0 ${isStaff ? 'and staff_id = ?' : ''} order by id desc limit ?`,
      isStaff ? [userId, n] : [n],
    )
      .then((rows) => rows.map((r) => ({ key: `p${r.id}`, kind: 'new-partner', title: `New partner request${r.city ? ` from ${r.city}` : ''} — approve it`, by: r.name, link: '/referrals', at: r.created_at })))
      .catch(() => []),
  );
  if (can('product')) {
    jobs.push(
      select(
        `select r.id, r.name, r.rating, r.created_at, p.name as product_name from product_reviews r left join products p on p.id = r.product_id
         where r.source = 'customer' order by r.id desc limit ?`,
        [n],
      )
        .then((rows) =>
          rows.map((r) => ({ key: `r${r.id}`, kind: 'new-review', title: `New ${r.rating}★ review on ${r.product_name ?? 'a product'} — approve it`, by: r.name, link: '/reviews', at: r.created_at })),
        )
        .catch(() => []), // table not migrated yet
    );
  }

  const all = (await Promise.all(jobs.map((j) => j.catch((err) => (logger.warn(`feed: ${err.message}`), []))))).flat();
  return all
    .filter((x) => x.at)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, n);
}
