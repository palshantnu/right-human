import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import type { TrustBadge } from '@/types/content';

export function TrustBadges({ badges }: { badges: TrustBadge[] }) {
  return (
    <section aria-labelledby="trust-heading" className="border-y border-slate-200 bg-surface py-8 md:py-10">
      <Container>
        <h2 id="trust-heading" className="sr-only">
          Why you can buy with confidence
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {badges.map((badge) => (
            <li key={badge.title} className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-primary-700 shadow-card">
                <Icon name={badge.icon} size={24} />
              </span>
              <span>
                <span className="block text-small font-bold text-ink">{badge.title}</span>
                <span className="block text-caption text-slate-500">{badge.description}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
