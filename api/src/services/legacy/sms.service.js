/** fast2sms DLT OTP (was hardcoded in AppController::loginpostotp; now from env). */
import { config } from '../../config/env.js';

/** Returns the parsed fast2sms JSON (or null when the body isn't JSON), like Http::get()->json(). */
export async function sendOtpSms(mobile, otp) {
  const { apiKey, senderId, templateId } = config.legacy.fast2sms;
  const params = new URLSearchParams({
    authorization: apiKey,
    route: 'dlt',
    sender_id: senderId,
    message: templateId,
    variables_values: `${otp}|`,
    flash: '0',
    numbers: String(mobile),
  });
  const response = await fetch(`https://www.fast2sms.com/dev/bulkV2?${params}`, { signal: AbortSignal.timeout(15000) });
  return response.json().catch(() => null);
}
