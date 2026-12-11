/**
 * After one minute in the app a logged-out user must log in: a full-screen login that cannot be
 * closed (no close button, Android back does nothing). The minute counts per visit: restarting the
 * app does not reset it, but after the app has been closed for 30 minutes the next visit gets a fresh minute.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { navigationRef } from '../navigation/router';
import { LoginForm } from '../screens/login';
import { useStore } from '../store/StoreProvider';
import { colors } from '../theme';

const FREE_MS = 60_000;
/** Screens the login never covers (the partner invite form is filled before having an account, like on the website). */
const OPEN_SCREENS = new Set(['PartnerJoin']);
const VISIT_KEY = 'rh_visit';
/** A visit ends when the app has not been open for this long; the next visit gets a fresh minute. */
const NEW_VISIT_GAP = 30 * 60_000;

type Visit = { start: number; seen: number };
async function readVisit(): Promise<Visit | null> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(VISIT_KEY)) ?? 'null') as Visit | null;
    return v && v.start > 0 && v.seen > 0 ? v : null;
  } catch {
    return null;
  }
}
async function visitStart(): Promise<number> {
  const now = Date.now();
  const v = await readVisit();
  const start = v && now - v.seen < NEW_VISIT_GAP && v.start <= now ? v.start : now;
  await AsyncStorage.setItem(VISIT_KEY, JSON.stringify({ start, seen: now })).catch(() => undefined);
  return start;
}
async function touchVisit() {
  const v = await readVisit();
  if (v) await AsyncStorage.setItem(VISIT_KEY, JSON.stringify({ ...v, seen: Date.now() })).catch(() => undefined);
}

export function LoginGate() {
  const { ready, user } = useStore();
  const [due, setDue] = useState(false);
  const [screen, setScreen] = useState<string | undefined>(undefined);

  useEffect(() => {
    const read = () => setScreen(navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined);
    read();
    return navigationRef.addListener('state', read);
  }, []);

  useEffect(() => {
    if (!ready || user) {
      setDue(false);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    const alive = setInterval(touchVisit, 15_000);
    visitStart().then((t0) => {
      if (!live) return;
      const wait = t0 + FREE_MS - Date.now();
      if (wait <= 0) setDue(true);
      else timer = setTimeout(() => setDue(true), wait);
    });
    return () => {
      live = false;
      clearInterval(alive);
      if (timer) clearTimeout(timer);
    };
  }, [ready, user]);

  return (
    <Modal visible={due && !user && !OPEN_SCREENS.has(screen ?? '')} animationType="slide" onRequestClose={() => undefined} statusBarTranslucent={false}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
        <View style={{ flex: 1 }}>
          <LoginForm title="Login to continue" onDone={() => setDue(false)} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
