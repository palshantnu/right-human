import type { Metadata } from 'next';
import { RefLanding } from '@/components/shop/RefLanding';
import { Container } from '@/components/ui/Container';
import { apiGetData } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return buildMetadata({ title: 'You are invited to Right Human', path: `/r/${code}`, noIndex: true });
}

/**
 * Partner referral link https://righthuman.in/r/{code}. On Android the app opens it directly (App Links);
 * otherwise this page saves the code and the visitor's first login links them to the partner.
 */
export default async function RefPage({ params }: Props) {
  const { code } = await params;
  const safe = String(code).replace(/[^A-Za-z0-9]/g, '').slice(0, 32).toUpperCase();
  let partner: string | null = null;
  try {
    const info = await apiGetData<{ valid: boolean; partner_name: string }>(`/api/web/referral/code/${safe}`, { revalidate: 60 });
    partner = info?.valid ? info.partner_name : null;
  } catch {
    partner = null;
  }
  return (
    <Container className="py-12 md:py-20">
      <RefLanding code={safe} partner={partner} />
    </Container>
  );
}
