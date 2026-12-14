/**
 * Make the OLD app (no update check of its own) tell its users to update. Off unless admin → App Update →
 * "Force old app users" is on (or LEGACY_FORCE_UPDATE=true). Only used on login (verifyotppost) and add-to-cart
 * (addtocart): the old app shows `message` from both in a toast. The new app sends X-App-Version on every
 * request and is never blocked. Never put this on order/payment endpoints (the old app calls them after payment).
 */
import { getSettings } from '../services/appVersion.service.js';

export async function legacyForceUpdate(req, res, next) {
  if (req.get('x-app-version')) return next();
  try {
    const s = await getSettings();
    if (!s.legacy_force) return next();
    return res.status(200).json({ status: false, message: s.legacy_message || 'Please update the Right Human app from the Play Store to continue.' });
  } catch {
    return next();
  }
}
