import { PolicyPage, policyMetadata } from '@/components/content/PolicyPage';

export async function generateMetadata() {
  return policyMetadata('shipping-policy');
}

export default function Page() {
  return <PolicyPage slug="shipping-policy" />;
}
