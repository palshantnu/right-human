/**
 * Old admin permissions (layouts/admin.blade.php):
 *  - per-user JSON in `rolepermission`.`permission`, e.g. {"order":"on","product":"off",...}
 *  - users.type: 1 super admin, 4 staff, 5 manager
 * The old panel only hid sidebar links; here the same keys are also enforced on the API.
 * Super admins (type 1) get every key, so a missing row can never lock them out.
 */
import { first } from '../utils/legacy/db.js';
import { forbidden, unauthenticated } from '../utils/AppError.js';

export const PERMISSION_KEYS = [
  'genralsetting',
  'websitecontent',
  'managewhatsapp',
  'customercare',
  'managenumber',
  'faqs',
  'websiteslider',
  'managesection',
  'productcategories',
  'employee',
  'customer',
  'gallery',
  'paymentgateway',
  'notification',
  'product',
  'order',
  'possale',
  'cancelorders',
];

export async function permissionsFor(user) {
  const type = String(user.get('type'));
  if (type === '1') return Object.fromEntries(PERMISSION_KEYS.map((k) => [k, true]));
  const row = await first('select * from `rolepermission` where `user_id` = ?', [user.id]);
  let raw = {};
  try {
    raw = row?.permission ? JSON.parse(row.permission) : {};
  } catch {
    raw = {};
  }
  return Object.fromEntries(PERMISSION_KEYS.map((k) => [k, raw[k] === 'on']));
}

/** Attaches req.adminType ('1' | '4' | '5') and req.permissions. */
export async function loadPermissions(req, _res, next) {
  if (!req.user) throw unauthenticated();
  req.adminType = String(req.user.get('type'));
  req.permissions = await permissionsFor(req.user);
  next();
}

/** Passes when the user has ANY of the keys. */
export function requirePermission(...keys) {
  return (req, _res, next) => {
    if (!keys.some((k) => req.permissions?.[k])) throw forbidden('You do not have permission for this section.');
    next();
  };
}

/** Passes when users.type is one of the given values (e.g. delete order: 1 or 5). */
export function requireType(...types) {
  return (req, _res, next) => {
    if (!types.includes(req.adminType)) throw forbidden();
    next();
  };
}
