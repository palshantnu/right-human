import type { Metadata } from 'next';
import { CreateMember } from '@/components/shop/CreateMember';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Add Member', description: 'Add a member to your team.', path: '/user/createmember', noIndex: true });
}

/** Old URL /user/createmember */
export default function CreateMemberPage() {
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 text-center text-h2 font-bold md:text-h1">Add a team member</h1>
      <CreateMember />
    </Container>
  );
}
