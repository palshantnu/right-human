import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

export function FindBusinessCta() {
  return (
    <section aria-labelledby="find-heading" className="py-6 md:py-10">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-primary-800 px-6 py-8 text-white md:flex md:items-center md:justify-between md:px-12 md:py-12">
          <div aria-hidden="true" className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-primary-600/40" />
          <div aria-hidden="true" className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-accent-500/20" />
          <div className="relative max-w-xl">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-caption font-semibold">
              <Icon name="target" size={14} /> Takes 2 minutes
            </p>
            <h2 id="find-heading" className="mt-3 text-h2 font-bold text-white md:text-h1">
              Not sure which business is right for you?
            </h2>
            <p className="mt-2 text-small text-primary-100 md:text-body">
              Answer a few questions about your budget, space and goals. We’ll suggest businesses that fit.
            </p>
          </div>
          <Button href="/find-your-business" variant="white" size="lg" className="relative mt-6 md:mt-0">
            Find your business <Icon name="arrow-right" size={18} />
          </Button>
        </div>
      </Container>
    </section>
  );
}
