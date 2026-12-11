import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer, type LinkingOptions, type PathConfigMap } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ComponentProps } from 'react';
import AccountScreen from '../screens/account';
import AiScreen from '../screens/ai';
import PartnerJoinScreen from '../screens/partner-join';
import AddressScreen from '../screens/address';
import CartScreen from '../screens/cart';
import CategoriesScreen from '../screens/categories';
import CheckoutScreen from '../screens/checkout';
import ConsultScreen from '../screens/consult';
import ContactScreen from '../screens/contact';
import FaqsScreen from '../screens/faqs';
import HomeScreen from '../screens/home';
import ListScreen from '../screens/list';
import LoginScreen from '../screens/login';
import OrderSuccessScreen from '../screens/order-success';
import OrdersScreen from '../screens/orders';
import PageScreen from '../screens/page';
import ProductScreen from '../screens/product';
import ProfileScreen from '../screens/profile';
import RefScreen from '../screens/ref';
import ReferScreen from '../screens/refer';
import SearchScreen from '../screens/search';
import SectionScreen from '../screens/section';
import SupportScreen from '../screens/support';
import VideosScreen from '../screens/videos';
import WebScreen from '../screens/web';
import WishlistScreen from '../screens/wishlist';
import { useT } from '../lib/i18n';
import { colors } from '../theme';
import { linkingScreens, navigationRef, type RootParams } from './router';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon = (active: IconName, inactive: IconName) =>
  function TabIcon({ color, focused, size }: { color: string; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
  };

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootParams>();

function Tabs() {
  const t = useT();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { borderTopColor: colors.line },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('Home'), tabBarIcon: icon('home', 'home-outline') }} />
      <Tab.Screen name="Categories" component={CategoriesScreen} options={{ title: t('Shop'), tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tab.Screen name="Videos" component={VideosScreen} options={{ title: t('Videos'), tabBarIcon: icon('play-circle', 'play-circle-outline') }} />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{ title: t('Orders'), headerShown: true, headerTitle: t('My orders'), headerShadowVisible: false, headerTitleStyle: { fontWeight: '700', fontSize: 17 }, tabBarIcon: icon('receipt', 'receipt-outline') }}
      />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: t('Account'), tabBarIcon: icon('person', 'person-outline') }} />
    </Tab.Navigator>
  );
}

const linking: LinkingOptions<RootParams> = {
  // Website links open the app too (Android App Links: web/public/.well-known/assetlinks.json).
  prefixes: ['righthuman://', 'https://righthuman.in', 'https://www.righthuman.in'],
  // Tabs is a nested navigator, which the flat RootParams type can't express.
  config: { screens: linkingScreens as unknown as PathConfigMap<RootParams> },
};

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.surface, primary: colors.primary } };

export function RootNavigator() {
  const t = useT();
  return (
    <NavigationContainer ref={navigationRef} linking={linking} theme={theme}>
      <Stack.Navigator
        screenOptions={{
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.white },
          contentStyle: { backgroundColor: colors.surface },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: t('Login'), presentation: 'modal' }} />
        <Stack.Screen name="Search" component={SearchScreen} options={{ title: t('Search') }} />
        <Stack.Screen name="Cart" component={CartScreen} options={{ title: t('My cart') }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: t('Checkout') }} />
        <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} options={{ title: t('Order placed'), headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="Product" component={ProductScreen} options={{ title: '' }} />
        <Stack.Screen name="Section" component={SectionScreen} options={{ title: t('Products') }} />
        <Stack.Screen name="List" component={ListScreen} options={{ title: t('Products') }} />
        <Stack.Screen name="Wishlist" component={WishlistScreen} options={{ title: t('Wishlist') }} />
        <Stack.Screen name="Address" component={AddressScreen} options={{ title: t('Delivery address') }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: t('My profile') }} />
        <Stack.Screen name="Support" component={SupportScreen} options={{ title: t('Help & support') }} />
        <Stack.Screen name="Consult" component={ConsultScreen} options={{ title: t('Customer service') }} />
        <Stack.Screen name="Faqs" component={FaqsScreen} options={{ title: t('FAQs') }} />
        <Stack.Screen name="Contact" component={ContactScreen} options={{ title: t('Contact us') }} />
        <Stack.Screen name="Page" component={PageScreen} options={{ title: '' }} />
        <Stack.Screen name="Web" component={WebScreen} options={{ title: '' }} />
        <Stack.Screen name="Ref" component={RefScreen} options={{ title: t('Welcome') }} />
        <Stack.Screen name="Refer" component={ReferScreen} options={{ title: t('Refer & Earn') }} />
        <Stack.Screen name="Ai" component={AiScreen} options={{ title: t('Right Human AI') }} />
        <Stack.Screen name="PartnerJoin" component={PartnerJoinScreen} options={{ title: t('Partner program') }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
