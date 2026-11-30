import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';

/** Page intro band holding the page's single <h1>. */
export function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <section className="border-b border-slate-200 bg-surface py-8 md:py-12">
      <Container>
        {children}
        <h1 className="mt-3 text-h2 font-bold md:text-h1">{title}</h1>
        {intro ? <p className="mt-3 max-w-2xl text-body text-slate-600">{intro}</p> : null}
      </Container>
    </section>
  );
}
