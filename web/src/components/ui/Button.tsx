import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'whatsapp' | 'white';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-primary-700 text-white hover:bg-primary-800 shadow-sm',
  accent: 'bg-accent-700 text-white hover:bg-accent-800 shadow-sm',
  outline: 'border border-primary-700 text-primary-700 bg-white hover:bg-primary-50',
  ghost: 'text-primary-700 hover:bg-primary-50',
  whatsapp: 'bg-whatsapp text-white hover:bg-[#054a42] shadow-sm',
  white: 'bg-white text-primary-800 hover:bg-primary-50 shadow-sm',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-small gap-1.5',
  md: 'h-11 px-5 text-small gap-2',
  lg: 'h-12 px-6 text-body gap-2',
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

type ButtonAsLink = CommonProps & { href: string; external?: boolean; 'aria-label'?: string };
type ButtonAsButton = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

/** Renders a <Link>/<a> when `href` is given, otherwise a <button>. */
export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { variant = 'primary', size = 'md', fullWidth, className, children } = props;
  const classes = cn(
    'inline-flex items-center justify-center rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
    variants[variant],
    sizes[size],
    fullWidth && 'w-full',
    className,
  );

  if (props.href !== undefined) {
    const { href, external } = props as ButtonAsLink;
    if (external || /^(https?:|tel:|mailto:)/.test(href)) {
      return (
        <a
          href={href}
          className={classes}
          aria-label={props['aria-label']}
          {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} aria-label={props['aria-label']}>
        {children}
      </Link>
    );
  }

  const { variant: _v, size: _s, fullWidth: _f, className: _c, children: _ch, type = 'button', ...rest } = props as ButtonAsButton;
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
