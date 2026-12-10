/**
 * After one minute in the app a logged-out user must log in: a full-screen login that cannot be
 * closed (no close button, Android back does nothing). The minute is counted from the first launch
 * and kept in AsyncStorage, so restarting the app does not reset it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoginForm } from '../screens/login';
import { useStore } from '../store/StoreProvider';
import { colors } from '../theme';

const FREE_MS = 60_000;
const START_KEY = 'rh_visit_start';

async function startedAt(): Promise<number> {
  const v = Number(await AsyncStorage.getItem(START_KEY).catch(() => null));
  if (v > 0 && v <= Date.now()) return v;
  const now = Date.now();
  await AsyncStorage.setItem(START_KEY, String(now)).catch(() => undefined);
  return now;
}

export function LoginGate() {
  const { ready, user } = useStore();
  const [due, setDue] = useState(false);

  useEffect(() => {
    if (!ready || user) {
      setDue(false);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    startedAt().then((t0) => {
      if (!live) return;
      const wait = t0 + FREE_MS - Date.now();
      if (wait <= 0) setDue(true);
      else timer = setTimeout(() => setDue(true), wait);
    });
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [ready, user]);

  return (
    <Modal visible={due && !user} animationType="slide" onRequestClose={() => undefined} statusBarTranslucent={false}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
        <View style={{ flex: 1 }}>
          <LoginForm title="Login to continue" onDone={() => setDue(false)} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
