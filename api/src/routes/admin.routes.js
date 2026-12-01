/**
 * Everything under /api/admin/* requires an authenticated admin (users.type 1/4/5).
 * Section access follows the old rolepermission keys (see middlewares/adminPermission.js).
 */
import { Router } from 'express';
import * as users from '../controllers/user.controller.js';
import * as uploads from '../controllers/upload.controller.js';
import * as panel from '../controllers/admin/panel.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { requireAdmin } from '../middlewares/role.js';
import { loadPermissions, requirePermission as can, requireType } from '../middlewares/adminPermission.js';
import { uploadSingle, IMAGE_MIMES } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { listUsersSchema } from '../validators/user.validator.js';

const router = Router();

router.use(authenticate, requireAdmin, loadPermissions);

router.get('/session', panel.session);
// Old dashboard showed the totals only to the super admin
router.get('/dashboard', requireType('1'), panel.dashboard);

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

router.get('/users', validate(listUsersSchema), users.index);
router.post('/uploads', uploadSingle('file', { folder: 'uploads', mimes: IMAGE_MIMES }), uploads.store);

export default router;
