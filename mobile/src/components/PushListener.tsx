/**
 * Firebase notifications while the app runs (old app: HomeScreen NotificationListner):
 *  - tap on a notification → open its product_link (product links open the product screen)
 *  - notification while the app is open → a dialog with a "View" button
 *  - logged-in users stay subscribed to "all_users"
 */
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { linkOf, listenForPush, subscribeAllUsers } from '../lib/push';
import { navigationRef, router } from '../navigation/router';
import { useStore } from '../store/StoreProvider';

/** https://righthuman.in/product/show/{variant}/{staff?} → '/product/{variant}' (+ staff), else a web page. */
export function openPushLink(link: string | null) {
  if (!link) return;
  const go = () => {
    const m = link.match(/^https?:\/\/(?:www\.)?righthuman\.in\/product\/show\/(\d+)(?:\/(\d+))?/i);
    if (m) router.push({ pathname: `/product/${m[1]}`, params: { staff: m[2] } });
    else if (/^https?:\/\//i.test(link)) router.push({ pathname: '/web', params: { url: link } });
  };
  // A notification that started the app can arrive before navigation is ready.
  let tries = 0;
  const wait = () => {
    if (navigationRef.isReady()) go();
    else if (tries++ < 50) setTimeout(wait, 100);
  };
  wait();
}

export function PushListener() {
  const { userId } = useStore();

  useEffect(() => {
    if (userId) subscribeAllUsers();
  }, [userId]);

  useEffect(
    () =>
      listenForPush({
        onOpen: openPushLink,
        onForeground: (msg) => {
          const title = msg.notification?.title ?? 'Right Human';
          const body = msg.notification?.body ?? '';
          const link = linkOf(msg);
          Alert.alert(title, body, link ? [{ text: 'Close', style: 'cancel' }, { text: 'View', onPress: () => openPushLink(link) }] : [{ text: 'OK' }]);
        },
      }),
    [],
  );

  return null;
}
