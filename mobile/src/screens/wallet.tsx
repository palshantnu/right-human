import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Field, H3, Small } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { formatDate, formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, space } from '../theme';

/** walletrequestsend + walletlist (old WithdrawalWallet / WalletWithdrawallist) */
export default function Wallet() {
  const { userId, notify } = useStore();
  const team = useAsync(() => (userId ? api.getTeam(userId) : Promise.resolve(null)), [userId]);
  const list = useAsync(() => (userId ? api.getWithdrawals(userId) : Promise.resolve([])), [userId]);
  const [f, setF] = useState({ name: '', bankaccountnumber: '', ifsc: '', amount: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const balance = team.data?.wallet ?? 0;

  async function submit() {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Enter the account holder name';
    if (!/^[0-9]{6,20}$/.test(f.bankaccountnumber)) e.bankaccountnumber = 'Enter a valid account number';
    if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(f.ifsc)) e.ifsc = 'Enter a valid IFSC code';
    const amt = Number(f.amount);
    if (!(amt > 0)) e.amount = 'Enter an amount';
    else if (amt > balance) e.amount = `You can withdraw up to ${formatINR(balance)}`;
    setErrors(e);
    if (Object.keys(e).length || !userId) return;
    setBusy(true);
    try {
      await api.requestWithdrawal(userId, { ...f, ifsc: f.ifsc.toUpperCase() });
      notify('success', 'Withdrawal request sent');
      setF({ name: '', bankaccountnumber: '', ifsc: '', amount: '' });
      list.reload();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not send request');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: space.lg, gap: space.lg }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => { team.reload(); list.refresh(); }} tintColor={colors.primary} />}
    >
      <Card style={{ backgroundColor: colors.primary }}>
        <Small style={{ color: '#d1fae5' }}>Wallet balance</Small>
        <Text style={{ color: colors.white, fontSize: 30, fontWeight: '800', marginTop: 4 }}>{formatINR(balance)}</Text>
      </Card>
      <Card>
        <H3 style={{ marginBottom: space.md }}>Withdraw to bank</H3>
        <Field label="Account holder name" value={f.name} onChangeText={set('name')} maxLength={20} error={errors.name} />
        <Field label="Account number" value={f.bankaccountnumber} onChangeText={(v) => set('bankaccountnumber')(v.replace(/\D/g, ''))} keyboardType="number-pad" error={errors.bankaccountnumber} />
        <Field label="IFSC code" value={f.ifsc} onChangeText={set('ifsc')} autoCapitalize="characters" maxLength={11} error={errors.ifsc} />
        <Field label="Amount (₹)" value={f.amount} onChangeText={(v) => set('amount')(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" error={errors.amount} />
        <Button title="Request withdrawal" onPress={submit} loading={busy} />
      </Card>
      <Card>
        <H3>Requests</H3>
        {(list.data ?? []).length ? (list.data ?? []).map((w) => (
          <View key={w.id} style={styles.row}>
            <View>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{formatINR(w.amount)}</Text>
              <Small style={{ color: colors.muted }}>{formatDate(w.datetime)} · A/c …{w.bankaccountnumber.slice(-4)}</Small>
            </View>
            <Text style={{ fontWeight: '700', color: w.status === 1 ? colors.success : colors.accent }}>{w.status === 1 ? 'Paid' : 'Pending'}</Text>
          </View>
        )) : <Small style={{ color: colors.muted, marginTop: space.sm }}>No withdrawal requests yet.</Small>}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
