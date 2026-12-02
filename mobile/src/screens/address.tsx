import { router } from '../navigation/router';
import { ScrollView } from 'react-native';
import { AddressForm } from '../components/AddressForm';
import { Card, Empty, Loading } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { useStore } from '../store/StoreProvider';
import { colors, space } from '../theme';

/** fetchaddress/{id} + delivery-address */
export default function AddressScreen() {
  const { userId, notify } = useStore();
  const q = useAsync(() => (userId ? api.getAddress(userId) : Promise.resolve(null)), [userId]);
  if (!userId) return <Empty title="Login first" action="Login" onAction={() => router.push('/login')} />;
  if (q.loading) return <Loading />;
  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
      <Card>
        <AddressForm
          userId={userId}
          initial={q.data}
          onSaved={() => {
            notify('success', 'Address saved');
            router.back();
          }}
        />
      </Card>
    </ScrollView>
  );
}
