'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/icons/Icon';
import { cn } from './cn';

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: 'left' | 'right' | 'bottom';
  children: ReactNode;
};

/**
 * Slide-in panel (mobile menu, filters). Escape/backdrop close, focus moves in and back.
 * Rendered into <body> with a portal: parents with backdrop-filter/transform (the sticky header)
 * would otherwise become the containing block and clip this `position: fixed` panel.
 */
export function Drawer({ open, onClose, title, side = 'left', children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panelRef.current) {
        // Keep focus inside the drawer.
        const focusable = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, [open, onClose]);

  const position = {
    left: 'inset-y-0 left-0 h-full w-[86%] max-w-sm',
    right: 'inset-y-0 right-0 h-full w-[86%] max-w-sm',
    bottom: 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl',
  }[side];
  const hiddenTransform = { left: '-translate-x-full', right: 'translate-x-full', bottom: 'translate-y-full' }[side];

  if (!mounted) return null;

  return createPortal(
    <div className={cn('fixed inset-0 z-[70]', open ? 'visible' : 'invisible')} aria-hidden={!open}>
      <div
        className={cn('absolute inset-0 bg-ink/50 transition-opacity', open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'absolute flex flex-col overflow-y-auto bg-white shadow-xl transition-transform duration-300 focus:outline-none',
          position,
          open ? 'translate-x-0 translate-y-0' : hiddenTransform,
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <p id={titleId} className="text-h3 font-bold text-ink">
            {title}
          </p>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  ,
    document.body,
  );
}
