/** Logged-in user and per-install ids, kept in AsyncStorage (same as the old app). No auth token is stored: the legacy API only uses user_id. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPushToken } from './push';
import type { SessionUser } from './types';

const USER_KEY = 'rh_user';
const DEVICE_KEY = 'rh_device';
const STAFF_KEY = 'rh_staff';
const REF_KEY = 'rh_ref';
const REF_DAYS = 30;
const VID_KEY = 'rh_vid';
const IR_KEY = 'rh_install_ref_done';

const getItem = (k: string) => AsyncStorage.getItem(k);
const setItem = (k: string, v: string) => AsyncStorage.setItem(k, v);
const delItem = (k: string) => AsyncStorage.removeItem(k);

export const authStorage = {
  async load(): Promise<SessionUser | null> {
    try {
      const raw = await getItem(USER_KEY);
      const u = raw ? (JSON.parse(raw) as SessionUser) : null;
      return u && u.user_id ? u : null;
    } catch {
      return null;
    }
  },
  save: (user: SessionUser) => setItem(USER_KEY, JSON.stringify(user)),
  clear: () => delItem(USER_KEY),

  /**
   * device_token for verifyotppost: the Firebase (FCM) token, like the old app, so the server can send
   * order-status pushes. Where push is unavailable (iOS for now) a stable per-install id fills the field.
   */
  async deviceToken(): Promise<string> {
    const fcmToken = await getPushToken();
    if (fcmToken) return fcmToken;
    const existing = await getItem(DEVICE_KEY);
    if (existing) return existing;
    const id = `rh-app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await setItem(DEVICE_KEY, id);
    return id;
  },

  /** Staff referral id (old app: employeeId from shared product links), sent as staff_id */
  getStaff: () => getItem(STAFF_KEY),
  setStaff: (id: string) => (/^\d{1,11}$/.test(id) ? setItem(STAFF_KEY, id) : Promise.resolve()),

  /** Partner code from a /r/{code} link or the Play Store install; sent as ref_code at login (attribution window). */
  async getRef(): Promise<string | null> {
    try {
      const raw = await getItem(REF_KEY);
      const v = raw ? (JSON.parse(raw) as { code: string; at: number; days?: number }) : null;
      if (!v || Date.now() - v.at > (v.days ?? REF_DAYS) * 86400000) return null;
      return v.code;
    } catch {
      return null;
    }
  },
  /** First-touch: a code that is still valid is not replaced by a later one (the server decides finally). */
  async setRef(code: string, days = REF_DAYS) {
    if (!/^[A-Za-z0-9]{4,32}$/.test(code)) return;
    const cur = await authStorage.getRef();
    if (cur && cur !== code.toUpperCase()) return;
    await setItem(REF_KEY, JSON.stringify({ code: code.toUpperCase(), at: Date.now(), days }));
  },
  /** Random id for this install (no personal data): lets the server remember partner-link visits before login. */
  async visitorId(): Promise<string> {
    const existing = await getItem(VID_KEY);
    if (existing) return existing;
    const id = `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 8)}`;
    await setItem(VID_KEY, id);
    return id;
  },
  installReferrerDone: async () => (await getItem(IR_KEY)) === '1',
  markInstallReferrerDone: () => setItem(IR_KEY, '1'),
  clearRef: () => delItem(REF_KEY),
};
