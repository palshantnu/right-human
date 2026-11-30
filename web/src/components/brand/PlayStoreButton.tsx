import { Icon } from '@/components/icons/Icon';
import { brand } from '@/data/site';
import { cn } from '@/components/ui/cn';

/** "Get it on Google Play"-style button (own design, not the official badge artwork). */
export function PlayStoreButton({ className }: { className?: string }) {
  return (
    <a
      href={brand.playStoreUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('inline-flex items-center gap-3 rounded-xl bg-ink px-4 py-2.5 text-white transition hover:bg-black', className)}
    >
      <Icon name="play" size={22} filled className="text-accent-400" />
      <span className="flex flex-col leading-tight">
        <span className="text-[0.65rem] uppercase tracking-wide text-slate-300">Get the app on</span>
        <span className="text-small font-semibold">Google Play</span>
      </span>
    </a>
  );
}
