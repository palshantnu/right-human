import { PolicyPage, policyMetadata } from '@/components/content/PolicyPage';

export async function generateMetadata() {
  return policyMetadata('refund-policy');
}

export default function Page() {
  return <PolicyPage slug="refund-policy" />;
}
