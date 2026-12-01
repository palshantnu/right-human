/**
 * People: AdminCustomerController (customers), UserController (employees),
 * ProductController::rolepermissionview/store, admin password change.
 */
import { AppError, ValidationError } from '../../utils/AppError.js';
import { count, first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { hashPassword } from '../../utils/password.js';
import { PERMISSION_KEYS } from '../../middlewares/adminPermission.js';
import { input } from './crud.js';
import { fileOf, saveUpload } from './files.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ── customers ────────────────────────────────────────────────────────────────

/** index: every user except id 1 and staff (type 4); User model SoftDeletes. Paginated + search here. */
export async function listCustomers({ q = '', page = 1, perPage = 25 }) {
  const where = ['u.id <> 1', '(u.type is null or u.type <> 4)', 'u.deleted_at is null'];
  const params = [];
  if (q) {
    where.push('(u.name like ? or u.phone like ? or u.email like ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const whereSql = `where ${where.join(' and ')}`;
  const total = await count(`select u.id from users u ${whereSql}`, params);
  const rows = await select(
    `select u.id, u.name, u.email, u.phone, u.type, u.status, u.wallet_amt, u.activate, u.created_at,
       a.address, a.city, a.state, a.pincode
     from users u
     left join user_addresses a on a.id = (select min(id) from user_addresses where user_id = u.id)
     ${whereSql} order by u.id desc limit ? offset ?`,
    [...params, perPage, (page - 1) * perPage],
  );
  return { rows, total, page, perPage };
}

export async function customerStatus(id, status) {
  if (!['0', '1'].includes(String(status))) throw new ValidationError({ status: ['The selected status is invalid.'] });
  const user = await first('select id from users where id = ? and deleted_at is null', [id]);
  if (!user) throw new AppError('User not found.', 404);
  await update('users', { status: Number(status), updated_at: now() }, 'id = ?', [id]);
  return { message: 'Status updated successfully!' };
}

/** destroy: status 0 + soft delete; a vendor (type 3) also loses its shop and products. */
export async function deleteCustomer(id) {
  const user = await first('select * from users where id = ? and deleted_at is null', [id]);
  if (!user) throw new AppError('User not found.', 404);
  if (Number(user.id) === 1 || ['1', '4', '5'].includes(String(user.type))) throw new AppError('Admin accounts cannot be deleted here.', 422);
  if (Number(user.type) === 3) {
    await update('vendors', { vendor_status: 0, deleted_at: now() }, 'user_id = ?', [id]);
    const products = await select('select id from products where vendor_id = ? and deleted_at is null', [id]);
    for (const p of products) await update('product_variants', { deleted_at: now() }, 'product_id = ?', [p.id]);
    await update('products', { deleted_at: now() }, 'vendor_id = ?', [id]);
  }
  await update('users', { status: 0, deleted_at: now(), updated_at: now() }, 'id = ?', [id]);
  return { message: 'User deleted successfully!' };
}

// ── employees (users.type 4 staff, 5 manager) ───────────────────────────────

export function employees() {
  return select('select id, name, email, phone, address, type, created_at from users where type in (4, 5) and deleted_at is null order by id desc');
}

export function employeesByRole(role) {
  return select('select id, name from users where type = ? and deleted_at is null order by name', [role]);
}

async function employeeInput(body, id = null) {
  const v = (k) => input(body, k);
  const errors = {};
  for (const k of ['name', 'email', 'phone', 'address']) if (!v(k)) errors[k] = [`The ${k} field is required.`];
  if (v('email') && !EMAIL.test(v('email'))) errors.email = ['The email must be a valid email address.'];
  if (!errors.email && v('email')) {
    const taken = await first(`select id from users where email = ?${id ? ' and id <> ?' : ''}`, id ? [v('email'), id] : [v('email')]);
    if (taken) errors.email = ['The email has already been taken.'];
  }
  if (!['4', '5'].includes(String(v('role')))) errors.role = ['Select a role.'];
  const password = v('password');
  if (!id && !password) errors.password = ['The password field is required.'];
  if (password && String(password).length < 6) errors.password = ['The password must be at least 6 characters.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const data = { name: v('name'), email: v('email'), phone: v('phone'), address: v('address'), type: Number(v('role')), updated_at: now() };
  // Plain-text copies (users.password_show) are no longer written.
  if (password) Object.assign(data, { password: await hashPassword(password), password_show: null });
  return data;
}

export async function createEmployee(body) {
  const data = await employeeInput(body);
  const id = await insert('users', { ...data, created_at: now() });
  return { id, message: 'User Employee successfully!' };
}

export async function updateEmployee(id, body) {
  const row = await first('select id from users where id = ? and type in (4, 5)', [id]);
  if (!row) throw new AppError('Employee not found.', 404);
  await update('users', await employeeInput(body, id), 'id = ?', [id]);
  return { message: 'Employee updated successfully!' };
}

/** employee_delete: only staff (type 4), hard delete, like before. */
export async function deleteEmployee(id) {
  const deleted = await remove('users', 'id = ? and type = 4', [id]);
  if (!deleted) throw new AppError('Employee not found or could not be deleted!', 422);
  await remove('rolepermission', 'user_id = ?', [id]);
  return { message: 'Employee deleted successfully!' };
}

// ── role permission ──────────────────────────────────────────────────────────

export async function getPermissions(userId) {
  const row = userId ? await first('select * from rolepermission where user_id = ?', [userId]) : null;
  const source = row ?? (await first('select * from defaultperimission'));
  let raw = {};
  try {
    raw = source?.permission ? JSON.parse(source.permission) : {};
  } catch {
    raw = {};
  }
  return { keys: PERMISSION_KEYS, permissions: Object.fromEntries(PERMISSION_KEYS.map((k) => [k, raw[k] === 'on'])), saved: Boolean(row) };
}

export async function savePermissions(body) {
  const userId = input(body, 'employee_id');
  const user = userId ? await first('select id from users where id = ? and type in (4, 5)', [userId]) : null;
  if (!user) throw new ValidationError({ employee_id: ['Select an employee.'] });
  const perms = body.permissions ?? {};
  const json = JSON.stringify(Object.fromEntries(PERMISSION_KEYS.map((k) => [k, perms[k] === true || perms[k] === 'on' ? 'on' : 'off'])));
  if (await first('select id from rolepermission where user_id = ?', [userId])) await update('rolepermission', { permission: json }, 'user_id = ?', [userId]);
  else await insert('rolepermission', { user_id: userId, permission: json });
  return { message: 'Permissions saved successfully.' };
}

// ── admin password (AdminLoginController::passwordchange — always user id 1) ─

export async function changeAdminPassword(body) {
  const email = input(body, 'email');
  const password = input(body, 'password_show') ?? input(body, 'password');
  const errors = {};
  if (!email || !EMAIL.test(email)) errors.email = ['The email must be a valid email address.'];
  if (!password || String(password).length < 6) errors.password = ['The password must be at least 6 characters.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);
  await update('users', { email, password: await hashPassword(password), password_show: null, updated_at: now() }, 'id = 1');
  return { message: 'Password Change successfully' };
}
