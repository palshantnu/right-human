/**
 * App update popup (GET /api/app/version). "Update available" can be skipped (asked again after a day);
 * "Update required" (build older than the minimum) cannot be closed and is checked again whenever the
 * app comes back to the foreground, e.g. after visiting the store without updating.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useCallback, useEffect, useState } from 'react';
import { AppState, BackHandler, Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { checkAppUpdate, type AppUpdate } from '../lib/api';
import { colors, radius, space } from '../theme';
import { Button } from './ui';

const SKIP_KEY = 'rh_update_skip';
const SKIP_MS = 24 * 60 * 60_000;

export function UpdateGate() {
  const [info, setInfo] = useState<AppUpdate | null>(null);

  const check = useCallback(async () => {
    const r = await checkAppUpdate();
    if (!r?.update || !r.store_url) return setInfo(null);
    if (!r.force) {
      try {
        const skip = JSON.parse((await AsyncStorage.getItem(SKIP_KEY)) ?? 'null') as { v: string; at: number } | null;
        if (skip && skip.v === r.latest && Date.now() - skip.at < SKIP_MS) return setInfo(null);
      } catch {
        // show it
      }
    }
    setInfo(r);
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  useEffect(() => {
    if (!info?.force) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [info?.force]);

  if (!info) return null;
  const later = async () => {
    await AsyncStorage.setItem(SKIP_KEY, JSON.stringify({ v: info.latest, at: Date.now() })).catch(() => undefined);
    setInfo(null);
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={info.force ? () => undefined : later}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.icon}><Ionicons name="rocket" size={30} color={colors.primary} /></View>
          <Text style={styles.title}>{info.force ? 'Update required' : 'Update available'}</Text>
          {info.latest ? <Text style={styles.version}>Version {info.latest}</Text> : null}
          <Text style={styles.text}>{info.message}</Text>
          <Button title="Update now" variant="primary" size="lg" style={{ alignSelf: 'stretch', marginTop: space.lg }} onPress={() => Linking.openURL(info.store_url!)} />
          {!info.force ? <Button title="Later" variant="ghost" style={{ alignSelf: 'stretch', marginTop: space.sm }} onPress={later} /> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: { width: '100%', maxWidth: 380, backgroundColor: colors.white, borderRadius: radius.lg, padding: space.xl, alignItems: 'center' },
  icon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink },
  version: { marginTop: 2, fontSize: 13, color: colors.muted },
  text: { marginTop: space.md, fontSize: 14, lineHeight: 21, color: colors.ink, textAlign: 'center' },
});
