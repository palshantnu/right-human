import { forbidden, unauthenticated } from '../utils/AppError.js';

/** Use after authenticate(). Admin = users.<USERS_ROLE_COLUMN> is one of ADMIN_ROLE_VALUES. */
export function requireAdmin(req, _res, next) {
  if (!req.user) throw unauthenticated();
  if (!req.user.isAdmin()) throw forbidden();
  next();
}

/** Generic variant for future roles: requireRole('admin', 'editor'). */
export function requireRole(column, ...values) {
  return (req, _res, next) => {
    if (!req.user) throw unauthenticated();
    if (!values.includes(String(req.user.get(column)))) throw forbidden();
    next();
  };
}
