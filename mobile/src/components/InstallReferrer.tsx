/**
 * Android: when the app was installed from a partner's Play Store link
 * (…&referrer=ref_code%3DCODE, see web /r/{code}), read CODE once on the first launch and remember it,
 * so the partner gets the customer even though the link opened the Play Store instead of the app.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { getInstallReferrer } from 'react-native-device-info';
import * as api from '../lib/api';
import { authStorage } from '../lib/auth-storage';

export function parseRefCode(referrer: string | null | undefined): string | null {
  if (!referrer) return null;
  try {
    const params = new URLSearchParams(decodeURIComponent(referrer));
    const code = params.get('ref_code') ?? '';
    return /^[A-Za-z0-9]{4,32}$/.test(code) ? code.toUpperCase() : null;
  } catch {
    return null;
  }
}

export function InstallReferrer() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    (async () => {
      if (await authStorage.installReferrerDone()) return;
      const referrer = await getInstallReferrer().catch(() => null);
      if (referrer === null) return; // Play service not ready: try again next launch
      const code = parseRefCode(referrer);
      if (code) {
        const vid = await authStorage.visitorId();
        try {
          const r = await api.recordRefVisit(code, vid, 'install');
          await authStorage.setRef(code, r.attribution_days);
        } catch (e) {
          if (!(e instanceof api.ApiError) || e.status === 0) return; // offline: try again next launch
        }
      }
      await authStorage.markInstallReferrerDone();
    })();
  }, []);
  return null;
}
