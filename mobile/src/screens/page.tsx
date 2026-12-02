import { useParams } from '../navigation/router';
import { ScreenOptions } from '../navigation/ScreenOptions';
import { ScrollView } from 'react-native';
import { HtmlView } from '../components/HtmlView';
import { Card, Empty, ErrorState, Loading } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { colors, space } from '../theme';

const KEYS: api.PageKey[] = ['about', 'privacy', 'returns', 'terms'];

/** about / privacy_policy / return_policy / term_conditions */
export default function Page() {
  const { key } = useParams<{ key: string }>();
  const k = (KEYS.includes(key as api.PageKey) ? key : 'about') as api.PageKey;
  const q = useAsync(() => api.getPage(k), [k]);
  return (
    <>
      <ScreenOptions options={{ title: q.data?.title ?? '' }} />
      {q.loading ? <Loading /> : q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : !q.data?.html ? <Empty title="Coming soon" /> : (
        <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg }}>
          <Card><HtmlView html={q.data.html} /></Card>
        </ScrollView>
      )}
    </>
  );
}
