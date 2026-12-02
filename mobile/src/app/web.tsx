import { Stack, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import { ErrorState, Loading } from '../components/ui';

/** In-app browser for courier tracking links (old app: ShowTrackingDetails) */
export default function Web() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  if (!url || !/^https?:\/\//.test(url)) return <ErrorState message="Invalid link" />;
  return (
    <>
      <Stack.Screen options={{ title: title ?? '' }} />
      <WebView source={{ uri: url }} startInLoadingState renderLoading={() => <Loading />} />
    </>
  );
}
