import type { ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { cn } from './cn';

export type AccordionItem = { id?: string; title: string; content: ReactNode };

/**
 * Native <details>/<summary> accordion: works without JavaScript, keyboard accessible,
 * and the answers stay in the HTML for search engines.
 */
export function Accordion({ items, className, defaultOpenFirst = false }: { items: AccordionItem[]; className?: string; defaultOpenFirst?: boolean }) {
  return (
    <div className={cn('divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white', className)}>
      {items.map((item, index) => (
        <details key={item.id ?? item.title} className="group" open={defaultOpenFirst && index === 0}>
          <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-ink hover:bg-surface">
            <span>{item.title}</span>
            <Icon name="chevron-down" size={20} className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5 text-small leading-relaxed text-slate-600 md:text-body">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
