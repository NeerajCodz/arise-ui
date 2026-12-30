import { cn } from '@/lib/utils';
import * as React from 'react';
import { KbdBase } from '../_base/kbd';
import { shouldUseShapeFrame } from '../_shared/shape-frame';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {}

const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, style, ...props }, ref) => {
    const framed = shouldUseShapeFrame(style);
    return (
      <KbdBase
        className={cn(
          'pointer-events-none inline-flex h-5 select-none items-center gap-1 bg-[var(--dp-surface)] px-1.5 font-mono text-[10px] font-medium text-[var(--text-muted)] opacity-100',
          framed ? 'cyber-shape-frame [--cyber-cut-tl:2px] [--cyber-cut-tr:0px] [--cyber-cut-br:0px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--dp-border)]' : 'rounded border border-[var(--dp-border)]',
          className
        )}
        style={style}
        ref={ref}
        {...props}
      />
    );
  }
);
Kbd.displayName = 'Kbd';

export { Kbd };
