import Image from 'next/image';
import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { whatsappLink } from '@/data/site';
import { formatINR } from '@/lib/format';
import type { StarterKit } from '@/types/content';

export function StarterKitBlock({ kit }: { kit: StarterKit }) {
  return (
    <section aria-labelledby="kit-heading" className="py-10 md:py-14">
      <Container>
        <div className="grid overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-card lg:grid-cols-2">
          <div className="relative aspect-[4/3] bg-gradient-to-br from-primary-50 to-surface lg:aspect-auto">
            <Image src={kit.image} alt={kit.imageAlt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-8" />
          </div>
          <div className="p-6 md:p-10">
            <p className="text-caption font-bold uppercase tracking-wider text-accent-700">{kit.eyebrow}</p>
            <h2 id="kit-heading" className="mt-2 text-h2 font-bold">
              {kit.title}
            </h2>
            <p className="mt-2 text-small text-slate-600 md:text-body">{kit.description}</p>

            <h3 className="mt-6 text-small font-bold">What’s included</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {kit.included.map((item) => (
                <li key={item} className="flex items-start gap-2 text-small text-slate-700">
                  <Icon name="check" size={18} className="mt-0.5 shrink-0 text-primary-600" strokeWidth={2.2} />
                  {item}
                </li>
              ))}
            </ul>

            <dl className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface p-4">
                <dt className="text-caption font-medium text-slate-500">Investment</dt>
                <dd className="mt-1 text-h3 font-bold text-ink">{formatINR(kit.investment)}</dd>
              </div>
              <div className="rounded-2xl bg-accent-50 p-4">
                <dt className="text-caption font-medium text-slate-500">Estimated earning*</dt>
                <dd className="mt-1 text-h3 font-bold text-accent-800">{kit.earningEstimate}</dd>
              </div>
            </dl>
            <p className="mt-3 text-caption text-slate-500">* {kit.disclaimer}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button href={`/product/show/${kit.variantId}`} variant="primary" size="lg">
                View combo
              </Button>
              <Button href={whatsappLink(`Hi Right Human, I want details about the ${kit.title}.`)} variant="whatsapp" size="lg">
                <Icon name="whatsapp" /> Ask on WhatsApp
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
