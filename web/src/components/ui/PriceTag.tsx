import { discountPercent } from '@/lib/catalog';
import { formatINR } from '@/lib/format';
import { cn } from './cn';

type PriceTagProps = {
  price: number;
  mrp: number;
  size?: 'sm' | 'lg';
  showTaxNote?: boolean;
  className?: string;
};

/** Selling price, MRP (struck through) and % off. */
export function PriceTag({ price, mrp, size = 'sm', showTaxNote = false, className }: PriceTagProps) {
  const off = discountPercent({ price, mrp });
  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={cn('font-bold text-ink', size === 'lg' ? 'text-h1' : 'text-body')}>
          <span className="sr-only">Price: </span>
          {formatINR(price)}
        </span>
        {off > 0 ? (
          <>
            <span className={cn('text-slate-500 line-through', size === 'lg' ? 'text-body' : 'text-caption')}>
              <span className="sr-only">MRP: </span>
              {formatINR(mrp)}
            </span>
            <span className={cn('font-bold text-primary-700', size === 'lg' ? 'text-body' : 'text-caption')}>{off}% off</span>
          </>
        ) : null}
      </p>
      {showTaxNote ? <p className="mt-1 text-caption text-slate-500">Inclusive of all taxes</p> : null}
      {size === 'lg' && off > 0 ? (
        <p className="mt-1 text-small font-semibold text-primary-700">You save {formatINR(mrp - price)}</p>
      ) : null}
    </div>
  );
}
