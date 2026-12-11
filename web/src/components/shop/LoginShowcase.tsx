import { Icon, type IconKey } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';

const PERKS: { icon: IconKey; title: string; text: string }[] = [
  { icon: 'target', title: 'Start your own business', text: 'Machines, kits and raw material for small investment' },
  { icon: 'truck', title: 'Track every order', text: 'Status, payment and delivery in one place' },
  { icon: 'graduation', title: 'Training & support', text: 'Setup videos and help on WhatsApp' },
];

/** Brand side of the login (page: left panel on desktop / top band on phones; 1-minute gate: header). */
export function LoginShowcase({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white', className)}>
      <span aria-hidden className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10" />
      <span aria-hidden className="absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-white/5" />
      <div className="relative">
        <span className="inline-flex rounded-2xl bg-white px-3 py-2 shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo.png" alt="Right Human" width={150} height={50} className={compact ? 'h-8 w-auto' : 'h-10 w-auto'} />
        </span>
        <p className={cn('font-bold tracking-tight', compact ? 'mt-4 text-h3' : 'mt-6 text-h2 md:text-h1')}>
          {compact ? 'Login to keep exploring' : 'Your business journey starts here'}
        </p>
        <p className="mt-1.5 max-w-sm text-small text-white/85">
          {compact ? 'Prices, offers and business guides are one step away.' : 'One login for the website and the Right Human app.'}
        </p>
        {!compact && (
          <ul className="mt-8 hidden space-y-5 md:block">
            {PERKS.map((p) => (
              <li key={p.title} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                  <Icon name={p.icon} size={20} />
                </span>
                <span>
                  <span className="block font-semibold">{p.title}</span>
                  <span className="block text-small text-white/80">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
