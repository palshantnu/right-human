import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { Step } from '@/types/content';

export function HowItWorks({ steps, title = 'How it works' }: { steps: Step[]; title?: string }) {
  return (
    <section aria-labelledby="how-heading" className="py-10 md:py-14">
      <Container>
        <SectionHeader id="how-heading" title={title} eyebrow="4 simple steps" align="center" />
        <ol className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
          {steps.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl bg-surface p-4 md:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary-700 shadow-card">
                  <Icon name={step.icon} size={22} />
                </span>
                <span className="text-caption font-bold text-primary-600">Step {index + 1}</span>
              </div>
              <h3 className="mt-3 text-small font-bold md:text-h3">{step.title}</h3>
              <p className="mt-1 text-caption text-slate-600 md:text-small">{step.description}</p>
              {index < steps.length - 1 ? (
                <Icon name="arrow-right" size={20} className="absolute top-1/2 -right-[18px] z-10 hidden -translate-y-1/2 text-primary-300 md:block" />
              ) : null}
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
