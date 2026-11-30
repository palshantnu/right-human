import { PolicyPage, policyMetadata } from '@/components/content/PolicyPage';

export async function generateMetadata() {
  return policyMetadata('cancellation-policy');
}

export default function Page() {
  return <PolicyPage slug="cancellation-policy" />;
}
