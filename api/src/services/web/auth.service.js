/** Website OTP login (UserLoginController loginpost / verifypost) → JWT. OTP is never returned. */
import { attribute } from '../referral.service.js';
import { AppError } from '../../utils/AppError.js';
import { exists, first, insert, update } from '../../utils/legacy/db.js';
import { now, rand } from '../../utils/legacy/php.js';
import { signAccessToken } from '../token.service.js';
import { logger } from '../../utils/logger.js';
import { config } from '../../config/env.js';
import { sendOtpSms } from '../legacy/sms.service.js';

const OTP_TTL_MINUTES = 10;

export async function sendOtp(mobile) {
  const otp = rand(100000, 999999);
  const ts = now();
  if (await exists('select * from `otp` where `mobile` = ?', [mobile])) {
    await update('otp', { otp, status: 1, updated_at: ts, created_at: ts }, '`mobile` = ?', [mobile]);
  } else {
    await insert('otp', { mobile, otp, status: 1, updated_at: ts, created_at: ts });
  }
  const sms = await sendOtpSms(mobile, otp).catch((err) => ({ error: err.message }));
  if (!sms?.return) {
    // fast2sms says why (wrong/missing key, no balance, DLT template...); the key itself is never logged
    logger.warn('send-otp: SMS not sent', { reason: sms?.message ?? sms?.error ?? 'no response', keySet: Boolean(config.legacy.fast2sms.apiKey) });
    throw new AppError('Failed to send OTP. Please try again.', 502);
  }
  return { sent: true };
}

export async function verifyOtp(mobile, otp, refCode = null, visitorId = null) {
  const record = await first(
    'select * from `otp` where `mobile` = ? and `otp` = ? and `status` = 1 and `updated_at` >= ?',
    [mobile, otp, now(-OTP_TTL_MINUTES)],
  );
  if (!record) throw new AppError('Invalid or expired OTP.', 401);
  await update('otp', { status: 0, updated_at: now() }, '`id` = ?', [record.id]);

  let user = await first('select * from `users` where `phone` = ?', [mobile]);
  if (!user) {
    const ts = now();
    await insert('users', { phone: mobile, status: 1, type: 0, created_at: ts, updated_at: ts });
    user = await first('select * from `users` where `phone` = ?', [mobile]);
  } else if (Number(user.status) !== 1 || user.deleted_at) {
    throw new AppError('Your account has been deactivated.', 403);
  }
  // came from a partner's referral link → link this new customer to the partner (never blocks login)
  if (refCode || visitorId) await attribute(user.id, refCode, 'web', visitorId);
  const { token, expiresIn } = signAccessToken(user);
  return { token, token_type: 'Bearer', expires_in: expiresIn, user: { id: user.id, name: user.name, email: user.email, phone: user.phone } };
}
