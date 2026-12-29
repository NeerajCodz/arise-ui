import * as React from 'react';
import { cn } from '@/lib/utils';
import { KbdBase } from '../_base/kbd';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {}

const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, ...props }, ref) => {
    return (
      <KbdBase
        className={cn(
          'pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded-full border border-[var(--ac-border)] bg-[var(--ac-surface)] px-1.5 font-mono text-[10px] font-medium text-[var(--text-muted)] opacity-100',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Kbd.displayName = 'Kbd';

export { Kbd };
