/** Saved addresses (UserController address_store / address_update / removeaddress). */
import { AppError } from '../../utils/AppError.js';
import { first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';

const INDIA_COUNTRY_ID = 103; // FrontendController::saveaddress hardcodes country 103

const view = (a) => ({
  id: a.id,
  name: a.name,
  phone: a.phone,
  email: a.email,
  country_id: a.country_id,
  state: a.state,
  city: a.city,
  area: a.area,
  landmark: a.landmark,
  pincode: a.pincode,
  address: a.address,
  type: a.address_home_office,
  is_default: String(a.default_address) === '1',
  saturday_open: a.saturday_open,
  sunday_open: a.sunday_open,
});

export async function list(userId) {
  const rows = await select('select * from `user_addresses` where `user_id` = ? and `deleted_at` is null order by `default_address` desc, `id` desc', [userId]);
  return rows.map(view);
}

export async function get(userId, id) {
  const row = await first('select * from `user_addresses` where `id` = ? and `user_id` = ? and `deleted_at` is null', [id, userId]);
  if (!row) throw new AppError('Address not found', 404);
  return row;
}

function fields(input) {
  const office = input.type === 'Office';
  return {
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    country_id: input.country_id ?? INDIA_COUNTRY_ID,
    pincode: input.pincode,
    state: input.state,
    city: input.city,
    area: input.area ?? null,
    landmark: input.landmark ?? null,
    address: input.address,
    address_home_office: input.type ?? 'Home',
    // only written when ticked for an office address, like the old form (columns are NOT NULL)
    ...(office && input.saturday_open ? { saturday_open: '1' } : {}),
    ...(office && input.sunday_open ? { sunday_open: '1' } : {}),
  };
}

/** address_store: default address → type 3 and other defaults cleared; else type 2 */
export async function create(userId, input) {
  const existingCount = (await list(userId)).length;
  const isDefault = Boolean(input.is_default) || existingCount === 0;
  if (isDefault) await update('user_addresses', { default_address: '0' }, "`user_id` = ? and `default_address` = '1'", [userId]);
  const ts = now();
  const id = await insert('user_addresses', {
    user_id: userId,
    ...fields(input),
    default_address: isDefault ? '1' : '0',
    address_type: isDefault ? '3' : '2',
    created_at: ts,
    updated_at: ts,
  });
  return view(await get(userId, id));
}

export async function updateAddress(userId, id, input) {
  await get(userId, id);
  const isDefault = Boolean(input.is_default);
  if (isDefault) await update('user_addresses', { default_address: '0' }, "`user_id` = ? and `default_address` = '1'", [userId]);
  await update(
    'user_addresses',
    { ...fields(input), ...(isDefault ? { default_address: '1', address_type: '3' } : {}), updated_at: now() },
    '`id` = ? and `user_id` = ?',
    [id, userId],
  );
  return view(await get(userId, id));
}

export async function removeAddress(userId, id) {
  await get(userId, id);
  await remove('user_addresses', '`id` = ? and `user_id` = ?', [id, userId]);
}

/** UserController::shipbillAddress → the JSON stored on orders (keys used by admin invoices) */
export async function orderAddressJson(userId, id) {
  const a = await get(userId, id);
  const country = await first('select `country_name` from `countries` where `id` = ?', [a.country_id]);
  const billing = {
    billing_name: a.name,
    billing_phone: a.phone,
    billing_email: a.email,
    billing_country: country?.country_name ?? null,
    billing_state: a.state,
    billing_city: a.city,
    billing_area: a.area,
    billing_pincode: a.pincode,
    billing_address: a.address,
    billing_address_type: a.address_home_office,
  };
  const shipping = {
    shipping_name: a.name,
    shipping_phone: a.phone,
    shipping_email: a.email,
    shipping_country: country?.country_name ?? null,
    shipping_state: a.state,
    shipping_city: a.city,
    shipping_area: a.area,
    shipping_landmark: a.landmark,
    shipping_pincode: a.pincode,
    shipping_address: a.address,
    shipping_address_type: a.address_home_office,
    shipping_saturday_open: a.saturday_open,
    shipping_sunday_open: a.sunday_open,
  };
  return { billing, shipping };
}
