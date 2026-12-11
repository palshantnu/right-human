/** AppController: login / OTP / profile endpoints */
import { attribute } from '../../services/referral.service.js';
import { signAccessToken } from '../../services/token.service.js';
import { config } from '../../config/env.js';
import { input } from '../../middlewares/legacyInput.js';
import { cartData, cartTotal, mobileUserData, userData, wishlistData } from '../../services/legacy/cart.service.js';
import { sendOtpSms } from '../../services/legacy/sms.service.js';
import { exists, first, insert, select, update } from '../../utils/legacy/db.js';
import { rawUser, userModel } from '../../utils/legacy/eloquent.js';
import { looseEq, now, rand } from '../../utils/legacy/php.js';
import { verifyPassword } from '../../utils/password.js';
import { laravelValidate, validateOrThrow } from '../../validators/legacy/laravelValidator.js';

const withOtp = (otp) => (config.legacy.returnOtpInResponse ? { otp } : {});

/** POST /api/login (email or phone + password) */
export async function login(req, res) {
  const email = input(req, 'email');
  const phone = input(req, 'phone');
  const password = input(req, 'password');
  const notFound = { status: '0', message: 'username or password not found', userdata: [], cartdata: [], carttotal: '', wishlistdata: [] };

  if (looseEq(password, '')) return res.json(notFound);
  let field;
  if (!looseEq(email, '')) field = 'email';
  else if (!looseEq(phone, '')) field = 'phone';
  else return res.json(notFound);

  // Auth::attempt(): first non-deleted user by credential, bcrypt check
  const user = await first(`select * from \`users\` where \`${field}\` = ? and \`users\`.\`deleted_at\` is null`, [field === 'email' ? email : phone]);
  if (!user || !(await verifyPassword(password ?? '', user.password))) {
    return res.json({ status: '0', message: 'username or password not match', userdata: [], cartdata: [], carttotal: '', wishlistdata: [] });
  }

  // Laravel: ->where('phone', $request->phone) — a null phone becomes `phone is null`
  const deviceToken = input(req, 'device_token');
  if (phone === null) await update('users', { device_token: deviceToken }, '`phone` is null');
  else await update('users', { device_token: deviceToken }, '`phone` = ?', [phone]);

  return res.json({
    status: '1',
    message: 'success',
    userdata: await userData(user.id),
    cartdata: await cartData(user.id),
    carttotal: await cartTotal(user.id),
    wishlistdata: await wishlistData(user.id),
  });
}

/** GET /api/logout */
export function logout(_req, res) {
  return res.json({ status: '1', message: 'User Succcessfully Logout' });
}

/** POST /api/loginpostotp */
export async function loginPostOtp(req, res) {
  await validateOrThrow(req.input, { phone: 'required|regex:/^[0-9]{10}$/' });
  try {
    const mobile = input(req, 'phone');
    const otp = rand(100000, 999999);
    const ts = now();
    // updateOrInsert(['mobile' => $mobile], [...])
    if (await exists('select * from `otp` where `mobile` = ?', [mobile])) {
      await update('otp', { otp, status: 1, updated_at: ts, created_at: ts }, '`mobile` = ?', [mobile]);
    } else {
      await insert('otp', { mobile, otp, status: 1, updated_at: ts, created_at: ts });
    }

    const sms = await sendOtpSms(mobile, otp);
    if (!sms?.return) {
      return res.status(500).json({ status: false, message: 'OTP sent failed.', error: sms });
    }
    return res.json({ ...withOtp(otp), status: true, message: 'OTP sent successfully.' });
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Something went wrong.', error: err.message });
  }
}

/** POST /api/verifyotppost */
export async function verifyOtpPost(req, res) {
  await validateOrThrow(req.input, {
    mobilenumber: 'required|regex:/^[0-9]{10}$/',
    otp: 'required|digits:6',
    device_token: 'required|string',
  });
  try {
    const mobile = input(req, 'mobilenumber');
    const deviceToken = input(req, 'device_token');
    const otpRecord = await first('select * from `otp` where `mobile` = ? and `otp` = ? and `status` = 1', [mobile, input(req, 'otp')]);
    if (!otpRecord) return res.status(401).json({ status: false, message: 'Invalid or expired OTP.' });

    await update('otp', { status: 0, updated_at: now() }, '`id` = ?', [otpRecord.id]);

    let user = await first('select * from `users` where `phone` = ?', [mobile]);
    if (!user) {
      const ts = now();
      await insert('users', { phone: mobile, device_token: deviceToken, status: 1, created_at: ts, updated_at: ts });
      user = await first('select * from `users` where `phone` = ?', [mobile]);
    } else if (!looseEq(user.status, 1)) {
      return res.status(403).json({ status: false, message: 'Your account has been deactivated.' });
    } else {
      await update('users', { device_token: deviceToken, updated_at: now() }, '`id` = ?', [user.id]);
    }

    // New app only: optional ref_code from a partner link. The response stays exactly as before.
    if (input(req, 'ref_code') || input(req, 'visitor_id')) await attribute(user.id, input(req, 'ref_code'), 'app', input(req, 'visitor_id'));

    const model = await first('select * from `users` where `users`.`id` = ? and `users`.`deleted_at` is null', [user.id]);
    if (!model) return res.status(500).json({ status: false, message: 'User could not be authenticated.' });

    const body = { status: true, message: 'Login successful.', user: userModel(model, { renameIdTo: 'user_id' }) };
    // New app only: asks with want_token=1 for a token (used by the AI order assistant). The old app never
    // sends it, so its response is exactly as before.
    if (looseEq(input(req, 'want_token'), 1)) body.token = signAccessToken({ id: model.id }, { expiresIn: '180d' }).token;
    return res.json(body);
  } catch (err) {
    return res.status(500).json({ status: false, message: 'Something went wrong.', error: err.message });
  }
}

/** POST /api/send-otp */
export async function sendOtp(req, res) {
  await validateOrThrow(req.input, { phone: 'required|numeric|digits:10' });
  const phone = input(req, 'phone');
  const user = await first('select * from `users` where `phone` = ?', [phone]);
  if (!user) return res.status(404).json({ message: 'Phone number not registered' });

  const otp = rand(100000, 999999);
  if (await first('select * from `mobile_otp` where `user_id` = ?', [user.id])) {
    await update('mobile_otp', { user_name: user.name, phone, otp }, '`user_id` = ?', [user.id]);
  } else {
    await insert('mobile_otp', { user_id: user.id, user_name: user.name, phone, otp });
  }
  return res.json({ ...withOtp(otp), message: 'Otp send successfully!' });
}

/** POST /api/loginotpvalidate */
export async function loginOtpValidate(req, res) {
  await validateOrThrow(req.input, { phone: 'required|numeric|digits:10', otp: 'required|digits:6', device_token: 'required' });
  const row = await first('select * from `mobile_otp` where `phone` = ?', [input(req, 'phone')]);
  // PHP strict !== : a numeric OTP in JSON never equals the varchar column
  if (!row || input(req, 'otp') !== row.otp) return res.status(401).json({ otp: '', message: 'Invalid OTP' });

  const id = row.user_id;
  const userdata = await mobileUserData(id);
  const wishdata = await wishlistData(id);
  const carttotal = await cartTotal(id);
  await update('users', { device_token: input(req, 'device_token') }, '`id` = ?', [id]);
  return res.json({ message: 'success', device_token: input(req, 'device_token'), userdata, wishdata, carttotal });
}

/** POST /api/check-mobile — the otp table has no user_id/user_name columns, so this fails like on the old server */
export async function checkMobile(req, res) {
  const phone = input(req, 'phone');
  if (await exists('select * from `users` where `phone` = ? and `users`.`deleted_at` is null', [phone])) {
    return res.json({ status: 0, message: 'Mobile Number Already Exists', data: [] });
  }
  const otp = rand(1111, 9999);
  await insert('otp', { user_id: '0', user_name: phone, otp_for: 1, otp, status: 1, created_at: now() });
  if (phone) {
    return res.json({ status: 1, message: 'OTP Send Successfully', data: { mobile_no: phone, ...withOtp(otp) } });
  }
  return res.json({ status: 0, message: 'Please Insert Mobile Number', data: [] });
}

/** POST /api/verify-mobile (queries a user_name column that does not exist → 500, as before) */
export async function verifyMobile(req, res) {
  const phone = input(req, 'phone');
  const otp = input(req, 'otp');
  if (!(await exists('select * from `otp` where `user_name` = ? and `otp` = ? and `otp_for` = 1', [phone, otp]))) {
    return res.json({ status: 0, message: 'OTP Not Exist', data: [] });
  }
  const row = await first('select * from `otp` where `user_name` = ? and `otp` = ? and `otp_for` = 1', [phone, otp]);
  const ageMinutes = Math.abs(Date.now() - new Date(String(row.created_at).replace(' ', 'T')).getTime()) / 60000;
  if (ageMinutes > 5) await update('otp', { status: 0 }, '`user_name` = ? and `otp` = ? and `otp_for` = 1', [phone, otp]);
  const fresh = await first('select * from `otp` where `user_name` = ? and `otp` = ? and `otp_for` = 1', [phone, otp]);
  if (looseEq(fresh.status, 1)) return res.json({ status: 1, message: 'Mobile Number Verified Successfully', data: phone });
  return res.json({ status: 0, message: 'OTP Expire', data: [] });
}

/** POST /api/update */
export async function updateProfile(req, res) {
  const errors = await laravelValidate(req.input, {
    id: 'required|exists:users,id',
    name: 'required|string|max:255',
    email: `required|email|max:255|unique:users,email,${input(req, 'id') ?? ''}`,
  });
  if (errors) return res.status(422).json({ error: errors });
  await update('users', { name: input(req, 'name'), email: input(req, 'email'), updated_at: now() }, '`id` = ?', [input(req, 'id')]);
  return res.json({ success: 'User updated successfully.' });
}

/** POST /api/userprofile */
export async function userProfile(req, res) {
  await validateOrThrow(req.input, { id: 'required|integer' });
  const user = await first('select * from `users` where `id` = ?', [input(req, 'id')]);
  if (!user) return res.json({ status: false, message: 'User not found' });
  const data = rawUser(user);
  const id = data.id;
  delete data.id;
  data.user_id = id;
  return res.json({ status: true, data });
}

/** GET /api/url */
export async function urlList(_req, res) {
  const products = await select('select `id`, `name` from `products`');
  return res.json({ status: true, user_id: null, products });
}

/** GET /api/user (auth:sanctum) → bare User model */
export function sanctumUser(req, res) {
  return res.json(userModel(req.legacyUser));
}
