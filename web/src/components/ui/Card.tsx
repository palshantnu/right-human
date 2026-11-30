import type { HTMLAttributes } from 'react';
import { cn } from './cn';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  as?: 'div' | 'article' | 'section';
  padded?: boolean;
  interactive?: boolean;
};

/** White rounded card with a soft shadow (16px radius). */
export function Card({ as: Tag = 'div', padded = true, interactive = false, className, ...props }: CardProps) {
  return (
    <Tag
      className={cn(
        'rounded-2xl border border-slate-200/70 bg-white shadow-card',
        padded && 'p-5',
        interactive && 'transition-shadow hover:shadow-card-hover',
        className,
      )}
      {...props}
    />
  );
}
