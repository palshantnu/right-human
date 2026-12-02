import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../store/StoreProvider';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.ink,
            headerTitleStyle: { fontWeight: '700', fontSize: 17 },
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.white },
            contentStyle: { backgroundColor: colors.surface },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ title: 'Login', presentation: 'modal' }} />
          <Stack.Screen name="search" options={{ title: 'Search' }} />
          <Stack.Screen name="cart" options={{ title: 'My cart' }} />
          <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
          <Stack.Screen name="order-success" options={{ title: 'Order placed', headerBackVisible: false, gestureEnabled: false }} />
          <Stack.Screen name="product/[id]" options={{ title: '' }} />
          <Stack.Screen name="section/[slug]" options={{ title: 'Products' }} />
          <Stack.Screen name="list/[kind]" options={{ title: 'Products' }} />
          <Stack.Screen name="orders" options={{ title: 'My orders' }} />
          <Stack.Screen name="wishlist" options={{ title: 'Wishlist' }} />
          <Stack.Screen name="address" options={{ title: 'Delivery address' }} />
          <Stack.Screen name="profile" options={{ title: 'My profile' }} />
          <Stack.Screen name="team" options={{ title: 'My team' }} />
          <Stack.Screen name="add-member" options={{ title: 'Add member' }} />
          <Stack.Screen name="wallet" options={{ title: 'Wallet' }} />
          <Stack.Screen name="support" options={{ title: 'Help & support' }} />
          <Stack.Screen name="consult" options={{ title: 'Talk to an expert' }} />
          <Stack.Screen name="faqs" options={{ title: 'FAQs' }} />
          <Stack.Screen name="contact" options={{ title: 'Contact us' }} />
          <Stack.Screen name="page/[key]" options={{ title: '' }} />
          <Stack.Screen name="web" options={{ title: '' }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
