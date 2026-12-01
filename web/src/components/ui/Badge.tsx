import type { ReactNode } from 'react';
import { cn } from './cn';

type Tone = 'discount' | 'new' | 'bestseller' | 'patented' | 'neutral' | 'success';

const tones: Record<Tone, string> = {
  discount: 'bg-primary-700 text-white',
  new: 'bg-accent-700 text-white',
  bestseller: 'bg-[#fef3c7] text-[#7c4a03]',
  patented: 'bg-primary-50 text-primary-800 ring-1 ring-primary-200',
  neutral: 'bg-slate-100 text-slate-700',
  success: 'bg-primary-50 text-primary-700',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-caption font-semibold', tones[tone], className)}>
      {children}
    </span>
  );
}
