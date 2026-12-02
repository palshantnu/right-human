import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer, type LinkingOptions, type PathConfigMap } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ComponentProps } from 'react';
import AccountScreen from '../screens/account';
import AddMemberScreen from '../screens/add-member';
import AddressScreen from '../screens/address';
import CartScreen from '../screens/cart';
import CategoriesScreen from '../screens/categories';
import CheckoutScreen from '../screens/checkout';
import ConsultScreen from '../screens/consult';
import ContactScreen from '../screens/contact';
import FaqsScreen from '../screens/faqs';
import HomeScreen from '../screens/home';
import LearnScreen from '../screens/learn';
import ListScreen from '../screens/list';
import LoginScreen from '../screens/login';
import OrderSuccessScreen from '../screens/order-success';
import OrdersScreen from '../screens/orders';
import PageScreen from '../screens/page';
import ProductScreen from '../screens/product';
import ProfileScreen from '../screens/profile';
import QuizScreen from '../screens/quiz';
import SearchScreen from '../screens/search';
import SectionScreen from '../screens/section';
import SupportScreen from '../screens/support';
import TeamScreen from '../screens/team';
import WalletScreen from '../screens/wallet';
import WebScreen from '../screens/web';
import WishlistScreen from '../screens/wishlist';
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
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tab.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Shop', tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tab.Screen name="Quiz" component={QuizScreen} options={{ title: 'Quiz', tabBarIcon: icon('compass', 'compass-outline') }} />
      <Tab.Screen name="Learn" component={LearnScreen} options={{ title: 'Learn', tabBarIcon: icon('play-circle', 'play-circle-outline') }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: 'Account', tabBarIcon: icon('person', 'person-outline') }} />
    </Tab.Navigator>
  );
}

const linking: LinkingOptions<RootParams> = {
  prefixes: ['righthuman://'],
  // Tabs is a nested navigator, which the flat RootParams type can't express.
  config: { screens: linkingScreens as unknown as PathConfigMap<RootParams> },
};

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.surface, primary: colors.primary } };

export function RootNavigator() {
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
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Login', presentation: 'modal' }} />
        <Stack.Screen name="Search" component={SearchScreen} options={{ title: 'Search' }} />
        <Stack.Screen name="Cart" component={CartScreen} options={{ title: 'My cart' }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
        <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} options={{ title: 'Order placed', headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="Product" component={ProductScreen} options={{ title: '' }} />
        <Stack.Screen name="Section" component={SectionScreen} options={{ title: 'Products' }} />
        <Stack.Screen name="List" component={ListScreen} options={{ title: 'Products' }} />
        <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'My orders' }} />
        <Stack.Screen name="Wishlist" component={WishlistScreen} options={{ title: 'Wishlist' }} />
        <Stack.Screen name="Address" component={AddressScreen} options={{ title: 'Delivery address' }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My profile' }} />
        <Stack.Screen name="Team" component={TeamScreen} options={{ title: 'My team' }} />
        <Stack.Screen name="AddMember" component={AddMemberScreen} options={{ title: 'Add member' }} />
        <Stack.Screen name="Wallet" component={WalletScreen} options={{ title: 'Wallet' }} />
        <Stack.Screen name="Support" component={SupportScreen} options={{ title: 'Help & support' }} />
        <Stack.Screen name="Consult" component={ConsultScreen} options={{ title: 'Talk to an expert' }} />
        <Stack.Screen name="Faqs" component={FaqsScreen} options={{ title: 'FAQs' }} />
        <Stack.Screen name="Contact" component={ContactScreen} options={{ title: 'Contact us' }} />
        <Stack.Screen name="Page" component={PageScreen} options={{ title: '' }} />
        <Stack.Screen name="Web" component={WebScreen} options={{ title: '' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
