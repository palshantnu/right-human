/**
 * Push notifications with Firebase Cloud Messaging — same behaviour as the old app (righthumanapp):
 *  - the FCM token is the `device_token` sent to verifyotppost (the server sends order-status pushes to it)
 *  - after login the app subscribes to the "all_users" topic (admin → Notification sends to that topic)
 *  - tapping a notification opens data.product_link (https://righthuman.in/product/show/{variant id})
 *
 * Android only for now (see react-native.config.js); on iOS every function quietly does nothing.
 */
import { PermissionsAndroid, Platform } from 'react-native';

type MessagingModule = typeof import('@react-native-firebase/messaging');
export type RemoteMessage = NonNullable<Awaited<ReturnType<MessagingModule['getInitialNotification']>>>;

const enabled = Platform.OS === 'android';
export const ALL_USERS_TOPIC = 'all_users';

/** Loaded lazily so iOS (no native module) never touches it. */
function fcm(): MessagingModule | null {
  if (!enabled) return null;
  try {
    return require('@react-native-firebase/messaging') as MessagingModule;
  } catch {
    return null;
  }
}

/** Android 13+ needs the runtime notification permission; older versions allow by default. */
export async function requestPushPermission(): Promise<boolean> {
  const m = fcm();
  if (!m) return false;
  try {
    if (Number(Platform.Version) >= 33) {
      const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      if (res !== PermissionsAndroid.RESULTS.GRANTED) return false;
    }
    await m.requestPermission(m.getMessaging());
    return true;
  } catch {
    return false;
  }
}

/** FCM token, or null when push is unavailable (iOS, no Play services, permission errors). */
export async function getPushToken(): Promise<string | null> {
  const m = fcm();
  if (!m) return null;
  try {
    return (await m.getToken(m.getMessaging())) || null;
  } catch {
    return null;
  }
}

export async function subscribeAllUsers(): Promise<void> {
  const m = fcm();
  if (!m) return;
  try {
    await m.subscribeToTopic(m.getMessaging(), ALL_USERS_TOPIC);
  } catch {
    // offline or no Play services: the next app start tries again
  }
}

/** The link a notification should open (server sends data.product_link). */
export function linkOf(message: RemoteMessage | null | undefined): string | null {
  const link = message?.data?.product_link;
  return typeof link === 'string' && link.trim() ? link.trim() : null;
}

/**
 * Listens for notifications while the app runs.
 *  onOpen: the user tapped a notification (app in background or started from it) → its link
 *  onForeground: a notification arrived while the app is open (Android shows nothing by itself)
 * Returns an unsubscribe function.
 */
export function listenForPush(handlers: { onOpen: (link: string | null) => void; onForeground: (message: RemoteMessage) => void }): () => void {
  const m = fcm();
  if (!m) return () => undefined;
  const messaging = m.getMessaging();
  m.getInitialNotification(messaging)
    .then((msg) => {
      if (msg) handlers.onOpen(linkOf(msg));
    })
    .catch(() => undefined);
  const offOpened = m.onNotificationOpenedApp(messaging, (msg) => handlers.onOpen(linkOf(msg)));
  const offMessage = m.onMessage(messaging, (msg) => handlers.onForeground(msg));
  return () => {
    offOpened();
    offMessage();
  };
}

/** Must run at startup, outside React (index.js): data handling for messages received in the background. */
export function registerBackgroundHandler(): void {
  const m = fcm();
  if (!m) return;
  try {
    m.setBackgroundMessageHandler(m.getMessaging(), async () => {
      // Notification messages are shown by the system; nothing else to do (same as the old app).
    });
  } catch {
    // ignore
  }
}
