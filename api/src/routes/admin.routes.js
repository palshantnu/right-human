/**
 * Everything under /api/admin/* requires an authenticated admin (users.type 1/4/5).
 * Section access follows the old rolepermission keys (see middlewares/adminPermission.js).
 */
import { Router } from 'express';
import * as users from '../controllers/user.controller.js';
import * as uploads from '../controllers/upload.controller.js';
import * as panel from '../controllers/admin/panel.controller.js';
import * as m from '../controllers/admin/modules.controller.js';
import { adminMultipart, fileOf, saveUpload } from '../services/admin/files.js';
import { recordAdminActivity, feed } from '../services/admin/activity.service.js';
import * as referral from '../services/referral.service.js';
import * as appVersion from '../services/appVersion.service.js';
import * as aiAdmin from '../services/ai/admin.service.js';
import * as knowledge from '../services/ai/knowledge.service.js';
import { dashboard as dashboardV2 } from '../services/admin/dashboard.service.js';
import { config } from '../config/env.js';
import { ValidationError } from '../utils/AppError.js';
import { success } from '../utils/response.js';
import { authenticate } from '../middlewares/auth.js';
import { requireAdmin } from '../middlewares/role.js';
import { loadPermissions, requirePermission as can, requireType } from '../middlewares/adminPermission.js';
import { uploadSingle, IMAGE_MIMES } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { listUsersSchema } from '../validators/user.validator.js';

const router = Router();

// multipart/form-data (image uploads) is parsed for every admin route; JSON bodies are untouched
router.use(authenticate, requireAdmin, loadPermissions, adminMultipart, recordAdminActivity);

router.get('/session', panel.session);
// Dashboard (Dec 2026 layout). Staff (type 4) see their own sales only.
const who = (req) => ({ adminType: req.adminType, userId: req.user.id, permissions: req.permissions });
router.get('/dashboard', async (req, res) => success(res, await dashboardV2(who(req), req.query)));
// Bell: admin activity + new orders / tickets / customers / reviews
router.get('/activities', async (req, res) => success(res, await feed(who(req), { limit: req.query.limit })));
// Referral program (staff see their own invites / partners; approve, % and payouts: admin & manager)
// AI assistant: settings (managers change them), usage / cost, conversation review, Knowledge Center
router.get('/ai/settings', async (_req, res) => success(res, await aiAdmin.getSettings()));
router.put('/ai/settings', async (req, res) => {
  const out = await aiAdmin.saveSettings(who(req), req.body);
  return success(res, await aiAdmin.getSettings(), out.message);
});
router.get('/ai/usage', async (req, res) => success(res, await aiAdmin.usage(req.query)));
router.get('/ai/conversations', async (req, res) => success(res, await aiAdmin.conversations(req.query)));
router.get('/ai/conversations/:id', async (req, res) => success(res, await aiAdmin.conversation(req.params.id)));
router.get('/ai/knowledge', async (req, res) => success(res, await knowledge.list(req.query)));
router.post('/ai/knowledge/import', async (req, res) => {
  const out = await knowledge.importSources(who(req));
  return success(res, out, out.message);
});
router.get('/ai/knowledge/:id', async (req, res) => success(res, await knowledge.get(req.params.id)));
router.post('/ai/knowledge', async (req, res) => success(res, await knowledge.create(who(req), req.body ?? {}), 'Document saved', 201));
router.put('/ai/knowledge/:id', async (req, res) => success(res, await knowledge.save(who(req), req.params.id, req.body ?? {}), 'Document saved'));
router.patch('/ai/knowledge/:id/status', async (req, res) => success(res, await knowledge.setStatus(who(req), req.params.id, req.body?.status), 'Status changed'));
// App update popup (new app) + force switch for the old app. Managers change them.
router.get('/app-update', async (_req, res) => success(res, await appVersion.getSettings()));
router.put('/app-update', async (req, res) => {
  const out = await appVersion.saveSettings(who(req), req.body);
  return success(res, await appVersion.getSettings(), out.message);
});
router.get('/referrals/settings', async (_req, res) => success(res, await referral.getSettings()));
router.put('/referrals/settings', async (req, res) => {
  const out = await referral.saveSettings(who(req), req.body);
  return success(res, await referral.getSettings(), out.message);
});
router.get('/referrals/report', async (req, res) => success(res, await referral.report(who(req), req.query)));
router.get('/referrals/users', async (req, res) => success(res, await referral.searchUsers(req.query.q)));
router.get('/referrals/invites', async (req, res) => success(res, await referral.listInvites(who(req))));
router.post('/referrals/invites', async (req, res) => success(res, await referral.createInvite(who(req), req.body), 'Invite link created'));
router.patch('/referrals/invites/:id/status', async (req, res) => success(res, null, (await referral.setInviteStatus(who(req), req.params.id, req.body?.status)).message));
router.get('/referrals/partners', async (req, res) => success(res, await referral.listPartners(who(req), req.query)));
router.get('/referrals/partners/:id', async (req, res) => success(res, await referral.partnerDetail(who(req), req.params.id)));
router.post('/referrals/partners/:id/approve', async (req, res) => {
  const out = await referral.approve(who(req), req.params.id, req.body);
  return success(res, { ref_url: out.ref_url }, out.message);
});
router.patch('/referrals/partners/:id/status', async (req, res) => success(res, null, (await referral.setPartnerStatus(who(req), req.params.id, req.body?.status, req.body)).message));
router.patch('/referrals/partners/:id/percent', async (req, res) => success(res, null, (await referral.setPercent(who(req), req.params.id, req.body)).message));
router.post('/referrals/commissions/pay', async (req, res) => success(res, null, (await referral.markPaid(who(req), req.body)).message));

// Images inside rich text (product description, blog): saved in the old public/ folder, returns an absolute URL
router.post('/editor-image', can('product', 'websitecontent'), async (req, res) => {
  const file = fileOf(req, 'file');
  if (!file) throw new ValidationError({ file: ['Choose an image.'] });
  // no SVG here: these files are served from the public folder without a sandbox
  const okType = /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) || /\.(jpe?g|png|webp|gif)$/i.test(file.originalname ?? '');
  if (!okType) throw new ValidationError({ file: ['Use a JPG, PNG, WebP or GIF image.'] });
  const name = await saveUpload(file, 'images/editor', { field: 'file', maxBytes: 5 * 1024 * 1024 });
  return success(res, { url: `${config.appUrl}/public/images/editor/${name}` }, 'Image uploaded');
});

// Orders (sidebar "Orders" → permission "order"; delete / assign / commission only type 1 and 5)
router.get('/orders', can('order', 'possale'), panel.orderList);
router.get('/staff', panel.staff);
router.get('/orders/:id', can('order', 'possale'), panel.orderShow);
router.post('/orders/:id/process', can('order', 'possale'), panel.orderProcess);
router.put('/order-details/:detailId/track', can('order', 'possale'), panel.orderTrack);
router.post('/orders/:id/assign-staff', can('order', 'possale'), requireType('1', '5'), panel.orderAssignStaff);
router.post('/orders/:id/commission', can('order', 'possale'), requireType('1', '5'), panel.orderCommission);
router.delete('/orders/:id', can('order', 'possale'), requireType('1', '5'), panel.orderDestroy);

// Cancel orders (old sidebar showed it with "possale")
router.get('/cancel-orders', can('possale', 'cancelorders'), panel.cancelOrders);

// Tickets: every admin; staff see only their own, assign/delete hidden from staff
router.get('/tickets', panel.ticketList);
router.patch('/tickets/:id/status', panel.ticketStatus);
router.post('/tickets/:id/assign', requireType('1', '5'), panel.ticketAssign);
router.delete('/tickets/:id', requireType('1', '5'), panel.ticketDestroy);

// Simple modules (FAQs, Website Slider, Gallery, Section, Notification, Banks) — see services/admin/resources.js
router.get('/r/:resource', m.resourceList);
router.get('/r/:resource/:id', m.resourceShow);
router.post('/r/:resource', m.resourceCreate);
router.post('/r/:resource/:id', m.resourceUpdate);
router.patch('/r/:resource/:id/status', m.resourceStatus);
router.delete('/r/:resource/:id', m.resourceDelete);

// General Settings
router.get('/settings/website-content', can('websitecontent'), m.websiteContent);
router.post('/settings/website-content', can('websitecontent'), m.saveWebsiteContent);
router.get('/settings/whatsapp', can('managewhatsapp'), m.whatsapp);
router.post('/settings/whatsapp', can('managewhatsapp'), m.saveWhatsapp);
router.get('/settings/customer-care', can('customercare'), m.customerCare);
router.post('/settings/customer-care', can('customercare'), m.saveCustomerCare);
router.get('/settings/numbers', can('managenumber'), m.infoNumber);
router.post('/settings/numbers', can('managenumber'), m.saveInfoNumber);
router.get('/settings/payment-gateway', can('paymentgateway'), m.paymentGateway);
router.post('/settings/payment-gateway', can('paymentgateway'), m.savePaymentGateway);
router.post('/settings/password', requireType('1'), m.changePassword);

// Manage Section (category tree under each section)
router.get('/options/categories', m.categoryOptions);
router.get('/options/sections', m.sectionOptions);
router.get('/options/products', m.productOptions);
router.get('/sections/:sectionId/tree', can('managesection', 'productcategories'), m.sectionTree);
router.get('/categories/:id', can('managesection', 'productcategories'), m.sectionNode);
router.get('/categories/:id/child-defaults', can('managesection', 'productcategories'), m.childDefaults);
router.post('/categories', can('managesection', 'productcategories'), m.createSection);
router.post('/categories/:id', can('managesection', 'productcategories'), m.updateSection);
router.patch('/categories/:id/status', can('managesection', 'productcategories'), m.sectionStatus);
router.delete('/categories/:id', can('managesection', 'productcategories'), m.deleteSection);
router.delete('/category-items/:kind/:id', can('managesection', 'productcategories'), m.deleteSectionChild);

// Product
router.get('/products', can('product'), m.productList);
router.get('/products/:id', can('product'), m.productShow);
router.post('/products', can('product'), m.productCreate);
router.post('/products/:id', can('product'), m.productUpdate);
router.patch('/products/:id/status', can('product'), m.productStatus);
router.post('/products/:id/show-on', can('product'), m.productShowOn);
router.post('/products/:id/meta', can('product'), m.productMeta);
router.delete('/products/:id', can('product'), m.productDelete);

// Pos Sale
router.get('/pos/customer', can('possale'), m.posCustomer);
router.post('/pos/orders', can('possale'), m.posCreate);
router.post('/stock', can('possale'), m.addStock);
router.get('/stock-alerts', can('possale'), m.stockAlerts);

// Customer / Employee / Role Permission
router.get('/customers', can('customer'), m.customers);
router.patch('/customers/:id/status', can('customer'), m.customerStatus);
router.delete('/customers/:id', can('customer'), m.customerDelete);
router.get('/employees', can('employee'), m.employees);
router.post('/employees', can('employee'), m.employeeCreate);
router.post('/employees/:id', can('employee'), m.employeeUpdate);
router.delete('/employees/:id', can('employee'), m.employeeDelete);
router.get('/role-permissions', requireType('1'), m.permissions);
router.post('/role-permissions', requireType('1'), m.savePermissions);

// Commission (old sidebar showed it to every admin; staff only see their own staff commission)
router.get('/commission/excel', m.excelCommission);
router.get('/commission/bank-statement', m.bankStatement);
router.get('/commission/staff', m.staffCommission);

router.get('/users', validate(listUsersSchema), users.index);
router.post('/uploads', uploadSingle('file', { folder: 'uploads', mimes: IMAGE_MIMES }), uploads.store);

export default router;
