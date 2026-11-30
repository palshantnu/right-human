import Image from 'next/image';
import { PlayStoreButton } from '@/components/brand/PlayStoreButton';
import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { brand, whatsappLink } from '@/data/site';

export function AppBanner() {
  return (
    <section aria-labelledby="app-heading" className="py-10 md:py-14">
      <Container>
        <div className="grid items-center gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-primary-700 to-primary-900 px-6 pt-8 text-white md:grid-cols-[1.3fr_1fr] md:px-12 md:pt-0">
          <div className="md:py-12">
            <h2 id="app-heading" className="text-h2 font-bold text-white md:text-h1">
              Your business partner, in your pocket
            </h2>
            <p className="mt-3 max-w-md text-small text-primary-100 md:text-body">
              Browse machines, track orders and get setup videos on the Right Human app. Prefer to talk? Order directly on WhatsApp.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PlayStoreButton />
              <Button href={whatsappLink()} variant="white" size="lg">
                <Icon name="whatsapp" className="text-whatsapp" /> {brand.whatsapp.display}
              </Button>
            </div>
          </div>
          <div className="relative mx-auto aspect-[3/4] w-56 self-end md:w-64">
            <Image src="/images/app/app-phone.svg" alt="Right Human app on a phone" fill sizes="256px" className="object-contain object-bottom" />
          </div>
        </div>
      </Container>
    </section>
  );
}
