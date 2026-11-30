import { PolicyPage, policyMetadata } from '@/components/content/PolicyPage';

export async function generateMetadata() {
  return policyMetadata('terms-and-conditions');
}

export default function Page() {
  return <PolicyPage slug="terms-and-conditions" />;
}
