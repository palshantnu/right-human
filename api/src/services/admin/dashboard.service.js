/**
 * Admin dashboard (Dec 2026 layout): KPI cards with change vs the previous period, daily sales chart,
 * order status split, top-selling products, staff-wise sales, tickets by status and recent orders.
 * Everything comes from the existing tables (orders, order_details, users, products, support_tickets).
 *
 * Period: range = today | week | month | year | custom (from, to as YYYY-MM-DD). Dates are compared on the
 * stored values, like the old panel (Laravel whereDate).
 * Staff (users.type 4) get the same page limited to their own orders.
 */
import { ValidationError } from '../../utils/AppError.js';
import { first, select } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';

const DAY = 86_400_000;
const iso = (d) => d.toISOString().slice(0, 10);
const parse = (s) => new Date(`${s}T00:00:00Z`);

export function periodOf(range = 'month', from, to) {
  const today = parse(now().slice(0, 10));
  let start;
  let end = today;
  if (range === 'today') start = today;
  else if (range === 'week') {
    start = new Date(today);
    start.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7)); // Monday
  } else if (range === 'year') start = new Date(Date.UTC(today.getUTCFullYear(), 0, 1));
  else if (range === 'custom') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(to ?? '')) {
      throw new ValidationError({ from: ['Choose a start and end date.'] });
    }
    start = parse(from);
    end = parse(to);
    if (end < start) [start, end] = [end, start];
    if ((end - start) / DAY > 366) throw new ValidationError({ from: ['Choose at most one year.'] });
  } else start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)); // month
  const days = Math.round((end - start) / DAY) + 1;
  const prevEnd = new Date(start.getTime() - DAY);
  const prevStart = new Date(prevEnd.getTime() - (days - 1) * DAY);
  return { range, from: iso(start), to: iso(end), prevFrom: iso(prevStart), prevTo: iso(prevEnd), days };
}

const change = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : cur > 0 ? 100 : 0);
const STATUS = { 0: 'Pending', 1: 'Processing', 2: 'On Delivery', 3: 'Dispatched', 4: 'Declined', 5: 'Completed' };

export async function dashboard({ adminType, userId }, q = {}) {
  const p = periodOf(q.range, q.from, q.to);
  const staffOnly = adminType === '4';
  const own = staffOnly ? ' and o.staff_id = ?' : '';
  const ownP = staffOnly ? [String(userId)] : [];
  const inRange = 'date(o.created_at) between ? and ?';

  const orderTotals = (a, b) =>
    first(`select count(*) as orders, coalesce(sum(o.grand_total),0) as revenue from orders o where ${inRange}${own}`, [a, b, ...ownP]);

  const [cur, prev, customers, newCustomers, prevCustomers, staff, managers, products, openTickets, prevTickets] = await Promise.all([
    orderTotals(p.from, p.to),
    orderTotals(p.prevFrom, p.prevTo),
    first("select count(*) as n from users where id <> 1 and (type is null or type not in (1,4,5)) and deleted_at is null"),
    first("select count(*) as n from users where id <> 1 and (type is null or type not in (1,4,5)) and date(created_at) between ? and ?", [p.from, p.to]),
    first("select count(*) as n from users where id <> 1 and (type is null or type not in (1,4,5)) and date(created_at) between ? and ?", [p.prevFrom, p.prevTo]),
    first('select count(*) as n from users where type = 4 and deleted_at is null'),
    first('select count(*) as n from users where type = 5 and deleted_at is null'),
    first('select count(*) as n from products where deleted_at is null'),
    first(`select count(*) as n from support_tickets where (status is null or status <> 'closed')${staffOnly ? ' and assigned_to = ?' : ''}`, ownP),
    first(`select count(*) as n from support_tickets where date(created_at) between ? and ?${staffOnly ? ' and assigned_to = ?' : ''}`, [p.prevFrom, p.prevTo, ...ownP]),
  ]);

  // daily series (or monthly when the period is longer than 62 days)
  const monthly = p.days > 62;
  const bucket = monthly ? "date_format(o.created_at, '%Y-%m')" : 'date(o.created_at)';
  const seriesRows = await select(
    `select ${bucket} as k, count(*) as orders, coalesce(sum(o.grand_total),0) as revenue from orders o where ${inRange}${own} group by k order by k`,
    [p.from, p.to, ...ownP],
  );
  const byKey = new Map(seriesRows.map((r) => [String(r.k), r]));
  const series = [];
  if (monthly) {
    const d = parse(p.from);
    d.setUTCDate(1);
    while (iso(d) <= p.to) {
      const k = iso(d).slice(0, 7);
      const r = byKey.get(k);
      series.push({ label: k, orders: Number(r?.orders ?? 0), revenue: Number(r?.revenue ?? 0) });
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
  } else {
    for (let t = parse(p.from).getTime(); t <= parse(p.to).getTime(); t += DAY) {
      const k = iso(new Date(t));
      const r = byKey.get(k);
      series.push({ label: k, orders: Number(r?.orders ?? 0), revenue: Number(r?.revenue ?? 0) });
    }
  }

  const [statusRows, topProducts, staffSales, ticketRows, recent] = await Promise.all([
    select(`select o.u_order_status as s, count(*) as n from orders o where ${inRange}${own} group by o.u_order_status`, [p.from, p.to, ...ownP]),
    select(
      `select d.product_id, max(d.product_name) as name, max(d.product_img) as image, count(distinct d.order_id) as orders,
         coalesce(sum(d.quantity),0) as qty, coalesce(sum(d.unit_price * d.quantity),0) as amount
       from order_details d join orders o on o.id = d.order_id
       where ${inRange}${own} and d.product_id is not null
       group by d.product_id order by orders desc, amount desc limit 6`,
      [p.from, p.to, ...ownP],
    ),
    // Staff-wise sales: every order that has a staff member (POS bills, staff links, assigned orders)
    select(
      `select s.id, s.name, s.type, count(*) as orders, coalesce(sum(o.grand_total),0) as sales,
         coalesce(sum(o.partial_amount),0) as collected,
         sum(case when o.online_offline = 'online' then 1 else 0 end) as online_orders,
         sum(case when o.payment_type = 'POS' then 1 else 0 end) as pos_orders,
         coalesce(sum(o.staffpercent),0) as commission,
         sum(case when o.status = 1 and o.staffpercent is not null then 1 else 0 end) as commission_unpaid
       from orders o join users s on s.id = o.staff_id
       where ${inRange}${own}
       group by s.id, s.name, s.type order by sales desc limit 20`,
      [p.from, p.to, ...ownP],
    ),
    select(`select coalesce(status, 'open') as s, count(*) as n from support_tickets${staffOnly ? ' where assigned_to = ?' : ''} group by s`, ownP),
    select(
      `select o.id, o.order_number, o.grand_total, o.payment_type, o.u_order_status, o.created_at, u.name, u.phone, s.name as staff_name
       from orders o left join users u on u.id = o.user_id left join users s on s.id = o.staff_id
       where 1=1${own} order by o.id desc limit 6`,
      ownP,
    ),
  ]);

  const statusCounts = Object.entries(STATUS).map(([k, label]) => ({
    status: Number(k),
    label,
    count: Number(statusRows.find((r) => String(r.s) === k)?.n ?? 0),
  }));

  return {
    period: p,
    scope: staffOnly ? 'own' : 'all',
    cards: {
      customers: { value: Number(customers.n), new: Number(newCustomers.n), change: change(Number(newCustomers.n), Number(prevCustomers.n)) },
      staff: { value: Number(staff.n), managers: Number(managers.n) },
      products: { value: Number(products.n) },
      orders: { value: Number(cur.orders), change: change(Number(cur.orders), Number(prev.orders)) },
      revenue: { value: Number(cur.revenue), change: change(Number(cur.revenue), Number(prev.revenue)) },
      openTickets: { value: Number(openTickets.n), newPrev: Number(prevTickets.n) },
    },
    series: { unit: monthly ? 'month' : 'day', points: series },
    orderStatus: statusCounts,
    topProducts: topProducts.map((r) => ({ ...r, orders: Number(r.orders), qty: Number(r.qty), amount: Number(r.amount) })),
    staffSales: staffSales.map((r) => ({
      id: r.id,
      name: r.name,
      role: Number(r.type) === 5 ? 'Manager' : Number(r.type) === 1 ? 'Admin' : 'Staff',
      orders: Number(r.orders),
      sales: Number(r.sales),
      collected: Number(r.collected),
      online: Number(r.online_orders),
      pos: Number(r.pos_orders),
      commission: Number(r.commission),
      commissionUnpaid: Number(r.commission_unpaid),
    })),
    tickets: ticketRows.map((r) => ({ status: r.s, count: Number(r.n) })),
    recentOrders: recent,
  };
}
