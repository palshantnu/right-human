import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';

/** The single <h1> of a page. */
export function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16">
      <Container>
        {children}
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
        {intro ? <p className="mt-4 max-w-2xl text-lg text-slate-600">{intro}</p> : null}
      </Container>
    </section>
  );
}
