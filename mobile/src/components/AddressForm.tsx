import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { INDIAN_STATES } from '../data/states';
import * as api from '../lib/api';
import type { LegacyAddress } from '../lib/types';
import { colors, radius, space } from '../theme';
import { Button, Field, H3, IconButton } from './ui';

type Form = { user_name: string; user_phone: string; user_mail: string; user_pincode: string; user_state: string; user_city: string; user_area: string; user_landmark: string };

/** Delivery address (one per user, like the old app). Saves through POST delivery-address. */
export function AddressForm({ userId, initial, onSaved, onCancel }: { userId: number; initial?: LegacyAddress | null; onSaved: () => void; onCancel?: () => void }) {
  const [form, setForm] = useState<Form>({
    user_name: initial?.user_name ?? '',
    user_phone: initial?.user_phone ? String(initial.user_phone) : '',
    user_mail: initial?.user_mail ?? '',
    user_pincode: initial?.user_pincode ? String(initial.user_pincode) : '',
    user_state: initial?.user_state ?? '',
    user_city: initial?.user_city ?? '',
    user_area: initial?.user_area ?? '',
    user_landmark: initial?.user_landmark ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // 6-digit pincode → fill city and state (like the old app); the customer can still change them
  const [pinNote, setPinNote] = useState<string | null>(null);
  useEffect(() => {
    const pin = form.user_pincode;
    if (!/^[1-9][0-9]{5}$/.test(pin)) return setPinNote(null);
    let live = true;
    setPinNote('Finding city…');
    api.lookupPincode(pin).then((d) => {
      if (!live) return;
      if (!d) return setPinNote(null);
      if (!d.found) return setPinNote('Pincode not found. Please type the city.');
      const norm = (x: string) => x.toLowerCase().replace(/[^a-z]/g, '');
      const state = d.state ? INDIAN_STATES.find((st) => norm(st) === norm(d.state!)) ?? INDIAN_STATES.find((st) => norm(d.state!).includes(norm(st))) : undefined;
      setForm((f) => ({ ...f, user_city: d.city ?? f.user_city, user_state: state ?? f.user_state }));
      setPinNote('City and state filled from the pincode');
    });
    return () => {
      live = false;
    };
  }, [form.user_pincode]);

  async function save() {
    const e: typeof errors = {};
    if (!form.user_name.trim()) e.user_name = 'Enter your name';
    if (!/^[0-9]{10}$/.test(form.user_phone)) e.user_phone = 'Enter a 10 digit mobile number';
    if (form.user_mail && !/^\S+@\S+\.\S+$/.test(form.user_mail)) e.user_mail = 'Enter a valid email';
    if (!/^[0-9]{6}$/.test(form.user_pincode)) e.user_pincode = 'Enter a 6 digit pincode';
    if (!form.user_state) e.user_state = 'Choose your state';
    if (!form.user_city.trim()) e.user_city = 'Enter your city';
    if (!form.user_area.trim()) e.user_area = 'Enter house no., street and area';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setError(null);
    try {
      await api.saveAddress(userId, { ...form, user_country: 'India' });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the address');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Field label="Full name" value={form.user_name} onChangeText={set('user_name')} autoComplete="name" error={errors.user_name} />
      <Field label="Mobile number" value={form.user_phone} onChangeText={(v) => set('user_phone')(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={10} autoComplete="tel" error={errors.user_phone} />
      <Field label="Email (optional)" value={form.user_mail} onChangeText={set('user_mail')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.user_mail} />
      <Field label="House no., building, street, area" value={form.user_area} onChangeText={set('user_area')} autoComplete="street-address" error={errors.user_area} />
      <Field label="Landmark (optional)" value={form.user_landmark} onChangeText={set('user_landmark')} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Field style={{ flex: 1 }} label="Pincode" value={form.user_pincode} onChangeText={(v) => set('user_pincode')(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} autoComplete="postal-code" error={errors.user_pincode} />
        <Field style={{ flex: 1 }} label="City" value={form.user_city} onChangeText={set('user_city')} error={errors.user_city} />
      </View>
      {pinNote ? <Text style={styles.pinNote}>{pinNote}</Text> : null}
      <Text style={styles.label}>State</Text>
      <Pressable onPress={() => setPicker(true)} accessibilityRole="button" accessibilityLabel="Choose state" style={[styles.select, errors.user_state ? { borderColor: colors.danger } : null]}>
        <Text style={{ color: form.user_state ? colors.ink : colors.muted, fontSize: 15 }}>{form.user_state || 'Select state'}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {errors.user_state ? <Text style={styles.err}>{errors.user_state}</Text> : null}
      {error ? <Text style={[styles.err, { marginTop: space.md }]}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.lg }}>
        {onCancel ? <Button title="Cancel" variant="outline" onPress={onCancel} style={{ flex: 1 }} /> : null}
        <Button title="Save address" onPress={save} loading={busy} style={{ flex: 1 }} />
      </View>

      <Modal visible={picker} animationType="slide" onRequestClose={() => setPicker(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
          <View style={styles.pickerBar}>
            <H3>Select state</H3>
            <IconButton icon="close" label="Close" onPress={() => setPicker(false)} />
          </View>
          <FlatList
            data={INDIAN_STATES}
            keyExtractor={(s) => s}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  set('user_state')(item);
                  setPicker(false);
                }}
                style={styles.option}
              >
                <Text style={{ fontSize: 15, color: colors.ink, fontWeight: item === form.user_state ? '700' : '400' }}>{item}</Text>
                {item === form.user_state ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

export function addressLine(a?: Partial<LegacyAddress> | null) {
  if (!a) return '';
  return [a.user_area, a.user_landmark, a.user_city, a.user_state, a.user_pincode].filter(Boolean).join(', ');
}

const styles = StyleSheet.create({
  pinNote: { fontSize: 12, color: colors.success, marginTop: -4, marginBottom: space.md },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  select: { height: 46, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white },
  err: { color: colors.danger, fontSize: 12, marginTop: 4 },
  pickerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  option: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
