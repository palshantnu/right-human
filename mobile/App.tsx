import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { InstallReferrer } from './src/components/InstallReferrer';
import { LoginGate } from './src/components/LoginGate';
import { PushListener } from './src/components/PushListener';
import { I18nProvider } from './src/lib/i18n';
import { RootNavigator } from './src/navigation/RootNavigator';
import { StoreProvider } from './src/store/StoreProvider';
import { UpdateGate } from './src/components/UpdateGate';
import { colors } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
      <StoreProvider>
        <StatusBar barStyle="dark-content" />
        <RootNavigator />
        <PushListener />
        <LoginGate />
        <InstallReferrer />
        <UpdateGate />
      </StoreProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
