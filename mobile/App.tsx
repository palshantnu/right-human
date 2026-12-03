import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PushListener } from './src/components/PushListener';
import { RootNavigator } from './src/navigation/RootNavigator';
import { StoreProvider } from './src/store/StoreProvider';
import { colors } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar barStyle="dark-content" />
        <RootNavigator />
        <PushListener />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
