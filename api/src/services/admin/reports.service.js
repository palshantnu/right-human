/**
 * Commission pages — OrderController::excelcommision, orderbankstatement, employeecommsionproduct.
 * Date filters work on the stored values, like Laravel's whereDate/whereMonth.
 */
import { select } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';

const today = () => now().slice(0, 10);

/** Monday..Sunday of the current week (Carbon startOfWeek / endOfWeek) */
function weekRange() {
  const d = new Date(`${today()}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7;
  const start = new Date(d);
  start.setUTCDate(d.getUTCDate() - dow);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  return [`${start.toISOString().slice(0, 10)} 00:00:00`, `${end.toISOString().slice(0, 10)} 23:59:59`];
}

function dateFilters(col, q, where, params) {
  const range = q.date_range ?? q.dateRange;
  if (range === 'today') {
    where.push(`date(${col}) = ?`);
    params.push(today());
  } else if (range === 'week') {
    where.push(`${col} between ? and ?`);
    params.push(...weekRange());
  } else if (range === 'month') {
    where.push(`month(${col}) = ?`);
    params.push(Number(today().slice(5, 7)));
  }
  const month = q.month ?? q.monthFilter;
  if (month) {
    where.push(`month(${col}) = ?`);
    params.push(Number(month));
  }
  const start = q.start_date ?? q.startDateFilter;
  if (start) {
    where.push(`date(${col}) >= ?`);
    params.push(start);
  }
  const end = q.end_date ?? q.endDateFilter;
  if (end) {
    where.push(`date(${col}) <= ?`);
    params.push(end);
  }
}

export async function excelCommission(q) {
  const where = [];
  const params = [];
  if (q.staff_id) {
    where.push('e.staff_id = ?');
    params.push(q.staff_id);
  }
  dateFilters('e.created_at', q, where, params);
  const whereSql = where.length ? `where ${where.join(' and ')}` : '';
  const rows = await select(
    `select e.*, u.name as user_name, s.name as staff_name, o.order_number, o.grand_total, o.staffpercent,
       (select d.product_name from order_details d where d.order_id = e.order_id order by d.id limit 1) as product_name,
       (select d.unit_price from order_details d where d.order_id = e.order_id order by d.id limit 1) as unit_price
     from excelcommision e
     left join users u on u.id = e.user_id
     left join users s on s.id = e.staff_id
     left join orders o on o.id = e.order_id
     ${whereSql} order by e.created_at desc`,
    params,
  );
  const staff = await select('select distinct u.id, u.name from users u join excelcommision e on e.staff_id = u.id order by u.name');
  const summary = await select(
    `select s.name, sum(e.commission_amount) as total_commission from excelcommision e join users s on s.id = e.staff_id
     ${q.staff_id ? 'where e.staff_id = ?' : ''} group by s.name order by s.name`,
    q.staff_id ? [q.staff_id] : [],
  );
  const total = rows.reduce((s, r) => s + (Number(r.staffpercent) || 0), 0);
  return { rows, staff, summary, total_commission: total };
}

export async function bankStatement(q) {
  const where = ["o.payment_type = 'POS'"];
  const params = [];
  if (q.paymentmethod) {
    where.push('o.payment_mode = ?');
    params.push(q.paymentmethod);
  }
  dateFilters('o.created_at', q, where, params);
  const rows = await select(
    `select o.id, o.utrnumber, o.order_number, o.payment_mode, o.grand_total, o.remaining_amount, o.partial_amount, o.staffpercent, o.created_at,
       b.bankname, b.upiname as upi_name
     from orders o left join addbanks b on o.paytm_id regexp '^[0-9]+$' and b.id = o.paytm_id
     where ${where.join(' and ')} order by o.created_at desc`,
    params,
  );
  return { rows };
}

/** employeecommsionproduct: staff see only their own; super admin can filter by staff. */
export async function staffCommission(q, { userId, adminType }) {
  const where = ["o.payment_type = 'POS'", 'o.staffpercent is not null'];
  const params = [];
  if (adminType === '1' && q.staff_id) {
    where.push('o.staff_id = ?');
    params.push(q.staff_id);
  }
  if (adminType !== '1') {
    where.push('o.staff_id = ?');
    params.push(String(userId));
  }
  dateFilters('o.created_at', q, where, params);
  const rows = await select(
    `select o.id, o.order_number, o.staff_id, o.staffpercent, o.created_at, u.name as staff_name
     from orders o join users u on u.id = o.staff_id where ${where.join(' and ')} order by o.created_at desc`,
    params,
  );
  return { rows, total: rows.reduce((s, r) => s + (Number(r.staffpercent) || 0), 0) };
}
