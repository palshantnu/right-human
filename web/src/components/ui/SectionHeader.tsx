import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { cn } from './cn';

type SectionHeaderProps = {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: { label: string; href: string };
  align?: 'left' | 'center';
  as?: 'h1' | 'h2';
  className?: string;
};

export function SectionHeader({ id, eyebrow, title, description, action, align = 'left', as: Heading = 'h2', className }: SectionHeaderProps) {
  const centered = align === 'center';
  return (
    <div className={cn('mb-6 flex items-end justify-between gap-4 md:mb-8', centered && 'flex-col items-center text-center', className)}>
      <div className={cn(centered && 'mx-auto max-w-2xl')}>
        {eyebrow ? <p className="mb-1.5 text-caption font-bold uppercase tracking-wider text-primary-600">{eyebrow}</p> : null}
        <Heading id={id} className={cn('font-bold', Heading === 'h1' ? 'text-h2 md:text-h1' : 'text-h2')}>
          {title}
        </Heading>
        {description ? <p className="mt-2 text-small text-slate-600 md:text-body">{description}</p> : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="inline-flex shrink-0 items-center gap-1 text-small font-semibold text-primary-700 hover:text-primary-800"
        >
          {action.label}
          <Icon name="chevron-right" size={16} />
        </Link>
      ) : null}
    </div>
  );
}
