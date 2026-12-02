/** Logged-in user, kept in the device keychain / keystore (expo-secure-store). */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { SessionUser } from './types';

const USER_KEY = 'rh_user';
const DEVICE_KEY = 'rh_device';
const STAFF_KEY = 'rh_staff';

// SecureStore is native only; the web preview falls back to localStorage.
const web = Platform.OS === 'web';
const getItem = (k: string) => (web ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k));
const setItem = (k: string, v: string) => (web ? Promise.resolve(globalThis.localStorage?.setItem(k, v)) : SecureStore.setItemAsync(k, v));
const delItem = (k: string) => (web ? Promise.resolve(globalThis.localStorage?.removeItem(k)) : SecureStore.deleteItemAsync(k));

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
   * verifyotppost needs a device_token (FCM token in the old app). Until push is set up in this
   * app we send a stable per-install id so the field is filled.
   */
  async deviceToken(): Promise<string> {
    const existing = await getItem(DEVICE_KEY);
    if (existing) return existing;
    const id = `rh-app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await setItem(DEVICE_KEY, id);
    return id;
  },

  /** Staff referral id (old app: employeeId from shared product links), sent as staff_id */
  getStaff: () => getItem(STAFF_KEY),
  setStaff: (id: string) => (/^\d{1,11}$/.test(id) ? setItem(STAFF_KEY, id) : Promise.resolve()),
};
