/** Admin panel modules beyond orders/tickets: generic resources, settings, catalog, POS, people, commission. */
import * as crud from '../../services/admin/crud.js';
import { RESOURCES } from '../../services/admin/resources.js';
import * as settings from '../../services/admin/settings.service.js';
import * as catalog from '../../services/admin/catalog.service.js';
import * as pos from '../../services/admin/pos.service.js';
import * as people from '../../services/admin/people.service.js';
import * as reports from '../../services/admin/reports.service.js';
import { AppError, forbidden } from '../../utils/AppError.js';
import { paginated, success } from '../../utils/response.js';

const pageOf = (req, fallback = 25) => ({
  page: Math.max(1, Number.parseInt(req.query.page, 10) || 1),
  perPage: Math.min(200, Math.max(1, Number.parseInt(req.query.per_page, 10) || fallback)),
  q: typeof req.query.q === 'string' ? req.query.q.trim() : '',
});
const done = (res, result) => success(res, result.id !== undefined ? { id: result.id } : null, result.message);

// ── generic resources (/r/:resource) ─────────────────────────────────────────

function resourceFor(req) {
  const res = RESOURCES[req.params.resource];
  if (!res) throw new AppError('Not Found', 404);
  const permOk = !res.perm || res.perm.some((k) => req.permissions?.[k]);
  const typeOk = !res.types || res.types.includes(req.adminType);
  if (!permOk || !typeOk) throw forbidden('You do not have permission for this section.');
  return res;
}

export const resourceList = async (req, res) => success(res, await crud.list(resourceFor(req), req));
export const resourceShow = async (req, res) => success(res, await crud.show(resourceFor(req), req.params.id));
export const resourceCreate = async (req, res) => done(res, await crud.create(resourceFor(req), req));
export const resourceUpdate = async (req, res) => done(res, await crud.edit(resourceFor(req), req.params.id, req));
export const resourceDelete = async (req, res) => done(res, await crud.destroy(resourceFor(req), req.params.id));
export const resourceStatus = async (req, res) => done(res, await crud.setStatus(resourceFor(req), req.params.id, req.body?.status));

// ── settings ─────────────────────────────────────────────────────────────────

export const websiteContent = async (_req, res) => success(res, await settings.websiteContent());
export const saveWebsiteContent = async (req, res) => done(res, await settings.saveWebsiteContent(req));
export const whatsapp = async (_req, res) => success(res, await settings.whatsapp());
export const saveWhatsapp = async (req, res) => done(res, await settings.saveWhatsapp(req.body ?? {}));
export const customerCare = async (_req, res) => success(res, await settings.customerCare());
export const saveCustomerCare = async (req, res) => done(res, await settings.saveCustomerCare(req.body ?? {}));
export const paymentGateway = async (_req, res) => success(res, await settings.paymentGateway());
export const savePaymentGateway = async (req, res) => done(res, await settings.savePaymentGateway(req));
export const infoNumber = async (_req, res) => success(res, await settings.infoNumber());
export const saveInfoNumber = async (req, res) => done(res, await settings.saveInfoNumber(req.body ?? {}));

// ── catalog ──────────────────────────────────────────────────────────────────

export const sectionTree = async (req, res) => success(res, await catalog.sectionTree(req.params.sectionId));
export const categoryOptions = async (_req, res) => success(res, await catalog.categoryOptions());
export const sectionOptions = async (_req, res) => success(res, await catalog.sectionOptions());
export const sectionNode = async (req, res) => success(res, await catalog.sectionNode(req.params.id));
export const childDefaults = async (req, res) => success(res, await catalog.childDefaults(req.params.id));
export const createSection = async (req, res) => done(res, await catalog.createSection(req));
export const updateSection = async (req, res) => done(res, await catalog.updateSection(req.params.id, req));
export const sectionStatus = async (req, res) => done(res, await catalog.sectionStatus(req.params.id, req.body?.status));
export const deleteSection = async (req, res) => done(res, await catalog.deleteSection(req.params.id));
export const deleteSectionChild = async (req, res) => done(res, await catalog.deleteSectionChild(req.params.kind, req.params.id));

export const productList = async (req, res) => paginated(res, req, await catalog.listProducts(pageOf(req)));
export const productOptions = async (_req, res) => success(res, await catalog.productOptions());
export const productShow = async (req, res) => success(res, await catalog.productDetail(req.params.id));
export const productCreate = async (req, res) => done(res, await catalog.createProduct(req));
export const productUpdate = async (req, res) => done(res, await catalog.updateProduct(req.params.id, req));
export const productStatus = async (req, res) => done(res, await catalog.productStatus(req.params.id, req.body?.status));
export const productDelete = async (req, res) => done(res, await catalog.deleteProduct(req.params.id));
export const productShowOn = async (req, res) => done(res, await catalog.productShowOn(req.params.id, req.body ?? {}));
export const productMeta = async (req, res) => done(res, await catalog.productMeta(req.params.id, req.body ?? {}));
export const addStock = async (req, res) => done(res, await catalog.addStock(req.body ?? {}));
export const stockAlerts = async (_req, res) => success(res, await catalog.stockAlerts());

// ── POS ──────────────────────────────────────────────────────────────────────

export const posCustomer = async (req, res) => {
  const row = await pos.customerByPhone(String(req.query.phone ?? ''));
  return row ? success(res, row) : res.json({ status: false, message: 'User not found!', data: null });
};
export const posCreate = async (req, res) => done(res, await pos.createPosOrder(req.body ?? {}, req.user.id));

// ── people ───────────────────────────────────────────────────────────────────

export const customers = async (req, res) => paginated(res, req, await people.listCustomers(pageOf(req)));
export const customerStatus = async (req, res) => done(res, await people.customerStatus(req.params.id, req.body?.status));
export const customerDelete = async (req, res) => done(res, await people.deleteCustomer(req.params.id));

export const employees = async (req, res) =>
  success(res, req.query.role ? await people.employeesByRole(req.query.role) : await people.employees());
export const employeeCreate = async (req, res) => done(res, await people.createEmployee(req.body ?? {}));
export const employeeUpdate = async (req, res) => done(res, await people.updateEmployee(req.params.id, req.body ?? {}));
export const employeeDelete = async (req, res) => done(res, await people.deleteEmployee(req.params.id));

export const permissions = async (req, res) => success(res, await people.getPermissions(req.query.user_id));
export const savePermissions = async (req, res) => done(res, await people.savePermissions(req.body ?? {}));
export const changePassword = async (req, res) => done(res, await people.changeAdminPassword(req.body ?? {}));

// ── commission ───────────────────────────────────────────────────────────────

export const excelCommission = async (req, res) => success(res, await reports.excelCommission(req.query));
export const bankStatement = async (req, res) => success(res, await reports.bankStatement(req.query));
export const staffCommission = async (req, res) =>
  success(res, await reports.staffCommission(req.query, { userId: req.user.id, adminType: req.adminType }));
