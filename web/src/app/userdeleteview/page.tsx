import type { Metadata } from 'next';
import { DeleteAccount } from '@/components/shop/DeleteAccount';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Delete Account', description: 'Request deletion of your Right Human account.', path: '/userdeleteview' });
}

/** Old URL /userdeleteview (account deletion page linked from Google Play) */
export default function DeleteAccountPage() {
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 text-center text-h2 font-bold md:text-h1">Delete your account</h1>
      <DeleteAccount />
    </Container>
  );
}
