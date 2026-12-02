import { useParams } from '../navigation/router';
import { ScreenOptions } from '../navigation/ScreenOptions';
import { WebView } from 'react-native-webview';
import { ErrorState, Loading } from '../components/ui';

/** In-app browser for courier tracking links (old app: ShowTrackingDetails) */
export default function Web() {
  const { url, title } = useParams<{ url: string; title?: string }>();
  if (!url || !/^https?:\/\//.test(url)) return <ErrorState message="Invalid link" />;
  return (
    <>
      <ScreenOptions options={{ title: title ?? '' }} />
      <WebView source={{ uri: url }} startInLoadingState renderLoading={() => <Loading />} />
    </>
  );
}
