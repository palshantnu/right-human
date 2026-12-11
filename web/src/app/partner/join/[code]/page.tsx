import type { Metadata } from 'next';
import { PartnerApply } from '@/components/shop/PartnerApply';
import { Container } from '@/components/ui/Container';
import { apiGetData } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return buildMetadata({ title: 'Become a Right Human partner', path: `/partner/join/${code}`, noIndex: true });
}

/** Invite link a staff member shares: the person sends a partner request; staff and admin approve it. */
export default async function PartnerJoinPage({ params }: Props) {
  const { code } = await params;
  const safe = String(code).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
  let staff: string | null = null;
  let name: string | null = null;
  let phoneHint: string | null = null;
  let valid = false;
  try {
    // no cache: a personal invite closes as soon as its form is sent
    const info = await apiGetData<{ valid: boolean; staff_name: string | null; name?: string | null; phone_hint?: string | null }>(`/api/web/referral/invite/${safe}`, { revalidate: 0 });
    valid = Boolean(info?.valid);
    staff = info?.staff_name ?? null;
    name = info?.name ?? null;
    phoneHint = info?.phone_hint ?? null;
  } catch {
    valid = false;
  }
  return (
    <Container className="py-10 md:py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-card md:p-10">
        <p className="text-small font-semibold uppercase tracking-wide text-primary-700">Right Human partner program</p>
        <h1 className="mt-2 text-h2 font-bold md:text-h1">Earn by referring customers</h1>
        {valid ? (
          <>
            <p className="mt-3 text-slate-600">
              {name ? `Hi ${name.split(' ')[0]}, ` : ''}
              {staff ? `${staff} from Right Human invited you. ` : ''}Fill in your details. After our team approves you, you get your own referral link and earn a commission on
              every order placed by people who join with it.
            </p>
            <div className="mt-8">
              <PartnerApply code={safe} name={name} phoneHint={phoneHint} />
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-amber-800">This invite link is not active any more: it may have been used already. If you sent the form, our team will contact you soon; otherwise ask Right Human for a new link.</p>
        )}
      </div>
    </Container>
  );
}
