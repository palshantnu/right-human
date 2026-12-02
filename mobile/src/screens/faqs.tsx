import { ScrollView } from 'react-native';
import { Accordion } from '../components/Accordion';
import { Card, ErrorState, Loading } from '../components/ui';
import { homeFaqs } from '../data/content';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { htmlToText } from '../lib/format';
import { colors, space } from '../theme';

/** faqs (admin-managed), falling back to the app's own FAQs */
export default function Faqs() {
  const q = useAsync(() => api.getFaqs(), []);
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const items = q.data?.length ? q.data.map((f) => ({ q: htmlToText(f.question), a: htmlToText(f.answer) })) : homeFaqs;
  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg }}>
      <Card style={{ paddingVertical: 0 }}>
        <Accordion items={items} />
      </Card>
    </ScrollView>
  );
}
