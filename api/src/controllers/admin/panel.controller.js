/** Admin panel (port of the old Laravel Blade backend): session, dashboard, orders, tickets, cancel orders. */
import * as orders from '../../services/admin/orders.service.js';
import * as tickets from '../../services/admin/tickets.service.js';
import { first } from '../../utils/legacy/db.js';
import { success, paginated } from '../../utils/response.js';

const pageOf = (req, fallback = 25) => ({
  page: Math.max(1, Number.parseInt(req.query.page, 10) || 1),
  perPage: Math.min(200, Math.max(1, Number.parseInt(req.query.per_page, 10) || fallback)),
});
const who = (req) => ({ adminType: req.adminType, userId: req.user.id });

/** GET /api/admin/session — who is logged in, what the sidebar may show, site name/logo */
export async function session(req, res) {
  const site = await first('select site_name, logo, admin_logo, favicon from `website_contents`');
  return success(res, {
    user: { id: req.user.id, name: req.user.get('name'), email: req.user.get('email'), type: req.adminType },
    permissions: req.permissions,
    site,
  });
}

export async function dashboard(_req, res) {
  return success(res, await orders.dashboard());
}

export async function orderList(req, res) {
  const scope = ['all', 'online', 'offline', 'pos'].includes(req.query.scope) ? req.query.scope : 'all';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  return paginated(res, req, await orders.listOrders({ scope, q, ...pageOf(req) }));
}

export async function staff(_req, res) {
  return success(res, await orders.staffList());
}

export async function orderShow(req, res) {
  return success(res, await orders.orderDetail(req.params.id));
}

export async function orderProcess(req, res) {
  const { message } = await orders.processOrder(req.params.id, req.body ?? {});
  return success(res, null, message);
}

export async function orderTrack(req, res) {
  const { message } = await orders.updateTrack(req.params.detailId, req.body ?? {});
  return success(res, null, message);
}

export async function orderAssignStaff(req, res) {
  const { message } = await orders.assignStaff(req.params.id, req.body?.staff_id);
  return success(res, null, message);
}

export async function orderCommission(req, res) {
  const { message } = await orders.updateCommission(req.params.id, req.body ?? {});
  return success(res, null, message);
}

export async function orderDestroy(req, res) {
  const { message } = await orders.deleteOrder(req.params.id);
  return success(res, null, message);
}

export async function cancelOrders(req, res) {
  return paginated(res, req, await orders.cancelOrders(pageOf(req, 50)));
}

export async function ticketList(req, res) {
  return success(res, await tickets.listTickets(who(req)));
}

export async function ticketStatus(req, res) {
  const { message } = await tickets.setStatus(req.params.id, req.body?.status, who(req));
  return success(res, null, message);
}

export async function ticketAssign(req, res) {
  const { message } = await tickets.assign(req.params.id, req.body?.assigned_to);
  return success(res, null, message);
}

export async function ticketDestroy(req, res) {
  const { message } = await tickets.destroy(req.params.id);
  return success(res, null, message);
}
