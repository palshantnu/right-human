import { Icon } from '@/components/icons/Icon';
import { cn } from './cn';

type RatingProps = {
  value: number;
  count?: number;
  /** compact = one star + number (cards); full = 5 stars */
  variant?: 'compact' | 'full';
  className?: string;
};

export function Rating({ value, count, variant = 'compact', className }: RatingProps) {
  const label = `Rated ${value.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ''}`;

  if (variant === 'compact') {
    return (
      <span className={cn('inline-flex items-center gap-1 text-caption font-semibold text-slate-700', className)} aria-label={label}>
        <span className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-1.5 py-0.5 text-primary-800" aria-hidden="true">
          {value.toFixed(1)}
          <Icon name="star" size={12} filled className="text-star" />
        </span>
        {count ? <span className="font-normal text-slate-500" aria-hidden="true">({count})</span> : null}
      </span>
    );
  }

  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const stars = (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star" size={16} filled />
      ))}
    </>
  );
  return (
    <span className={cn('inline-flex items-center gap-2', className)} role="img" aria-label={label}>
      <span className="relative inline-flex text-slate-300" aria-hidden="true">
        {stars}
        <span className="absolute inset-0 inline-flex overflow-hidden text-star" style={{ width: `${pct}%` }}>
          {stars}
        </span>
      </span>
      <span className="text-small font-semibold text-slate-700" aria-hidden="true">
        {value.toFixed(1)}
        {count ? <span className="font-normal text-slate-500"> · {count} reviews</span> : null}
      </span>
    </span>
  );
}
