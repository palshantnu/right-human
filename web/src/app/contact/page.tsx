import type { Metadata } from 'next';
import { TextAreaField, TextField } from '@/components/forms/FormField';
import { Icon } from '@/components/icons/Icon';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { PlayStoreButton } from '@/components/brand/PlayStoreButton';
import { brand, whatsappLink } from '@/data/site';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Contact Us',
    description: `Contact ${brand.name}: call ${brand.concernsPhone.display} for any concerns or order on WhatsApp at ${brand.whatsapp.display}.`,
    path: '/contact',
  });
}

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact us" intro="Questions about a machine, an order or which business to start? We’re here to help.">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Contact Us', path: '/contact' }]} />
      </PageHeader>

      <Container className="grid gap-8 py-10 md:py-14 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          <Card>
            <Icon name="whatsapp" size={28} className="text-whatsapp" />
            <h2 className="mt-3 text-h3 font-bold">Order & enquiries on WhatsApp</h2>
            <p className="mt-1 text-small text-slate-600">Fastest way to reach us for prices, orders and setup help.</p>
            <Button href={whatsappLink()} variant="whatsapp" className="mt-4">
              Chat: {brand.whatsapp.display}
            </Button>
          </Card>
          <Card>
            <Icon name="phone" size={28} className="text-primary-700" />
            <h2 className="mt-3 text-h3 font-bold">Any concerns? Call us</h2>
            <a href={`tel:${brand.concernsPhone.tel}`} className="mt-1 block text-h3 font-bold text-primary-700 hover:underline">
              {brand.concernsPhone.display}
            </a>
          </Card>
          <Card>
            <Icon name="smartphone" size={28} className="text-primary-700" />
            <h2 className="mt-3 text-h3 font-bold">Right Human app</h2>
            <p className="mt-1 text-small text-slate-600">Browse products and track orders on Android.</p>
            <PlayStoreButton className="mt-4" />
          </Card>
        </div>

        <Card padded={false} className="p-6 md:p-8">
          <h2 className="text-h2 font-bold">Send us a message</h2>
          <p id="form-note" className="mt-2 rounded-xl bg-accent-50 px-4 py-3 text-small text-accent-800">
            The online form is coming soon. For now, please reach us on WhatsApp or by phone.
          </p>
          {/* Static UI: no submit handler yet (the API-wired version is components/forms/ContactForm.tsx). */}
          <form className="mt-6 space-y-5" aria-describedby="form-note">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Name" name="name" autoComplete="name" />
              <TextField label="Mobile number" name="phone" type="tel" autoComplete="tel" inputMode="tel" />
              <TextField label="Email (optional)" name="email" type="email" autoComplete="email" />
              <TextField label="City" name="city" autoComplete="address-level2" />
            </div>
            <TextAreaField label="How can we help?" name="message" rows={5} />
            <Button type="button" variant="primary" size="lg" aria-disabled="true">
              Send message
            </Button>
          </form>
        </Card>
      </Container>
    </>
  );
}
