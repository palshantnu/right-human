/** Opened by a partner's referral link (https://righthuman.in/r/{code}): saves the code for the next login. */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, H1, P, Small } from '../components/ui';
import * as api from '../lib/api';
import { authStorage } from '../lib/auth-storage';
import { router, useParams } from '../navigation/router';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

export default function Ref() {
  const { code = '' } = useParams<{ code?: string }>();
  const { user } = useStore();
  const [partner, setPartner] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    authStorage
      .visitorId()
      .then((vid) => api.recordRefVisit(code, vid, 'app'))
      .then((r) => {
        setPartner(r.partner_name ?? '');
        authStorage.setRef(code, r.attribution_days);
      })
      .catch((e) => {
        if (!(e instanceof api.ApiError) || e.status === 0) authStorage.setRef(code); // offline: keep it, the server checks at login
      });
  }, [code]);

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={styles.badge}><Ionicons name="gift-outline" size={34} color={colors.white} /></View>
      <H1 style={{ textAlign: 'center' }}>{partner ? `${partner} invited you to Right Human` : 'Welcome to Right Human'}</H1>
      <P style={{ textAlign: 'center', color: colors.muted }}>Natural, chemical-free products delivered to your door.</P>
      {user ? (
        <>
          <Small style={{ textAlign: 'center', color: colors.muted }}>You are already logged in. Happy shopping!</Small>
          <Button title="Start shopping" full onPress={() => router.replace('/')} />
        </>
      ) : (
        <>
          <Button title="Join & start shopping" icon="log-in-outline" full onPress={() => router.replace({ pathname: '/login', params: { redirect: '/' } })} />
          <Button title="Browse first" variant="outline" full onPress={() => router.replace('/')} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.lg, backgroundColor: colors.white },
  badge: { alignSelf: 'center', width: 72, height: 72, borderRadius: radius.pill, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
});
