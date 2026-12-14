/**
 * Make the OLD app (no update check of its own) tell its users to update. Off unless LEGACY_FORCE_UPDATE=true.
 * Only used on login (verifyotppost) and add-to-cart (addtocart): the old app shows `message` from both in a
 * toast. The new app sends X-App-Version on every request and is never blocked.
 */
import { config } from '../config/env.js';

export function legacyForceUpdate(req, res, next) {
  if (!config.appUpdate.legacyForce || req.get('x-app-version')) return next();
  return res.status(200).json({ status: false, message: config.appUpdate.legacyMessage });
}
