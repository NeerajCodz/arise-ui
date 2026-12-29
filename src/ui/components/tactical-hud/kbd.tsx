import * as React from 'react';
import { cn } from '@/lib/utils';
import { tacticalHudEffectsClass, type TacticalHudEffects } from './_effects';
import { KbdBase } from '../_base/kbd';
import { shouldUseShapeFrame } from '../_shared/shape-frame';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
  effects?: TacticalHudEffects;
}

const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, style, effects = 'on', ...props }, ref) => {
    const framed = shouldUseShapeFrame(style);
    return (
      <KbdBase
        className={cn(tacticalHudEffectsClass(effects), 
          'pointer-events-none inline-flex h-5 select-none items-center gap-1 bg-[var(--th-surface)] px-1.5 font-sans text-[10px] font-medium text-[var(--text-muted)] opacity-100',
          framed ? 'cyber-shape-frame [--cyber-cut-tl:0px] [--cyber-cut-tr:2px] [--cyber-cut-br:0px] [--cyber-cut-bl:2px] [--cyber-border-width:1px] [--cyber-border-color:var(--th-hex-line)]' : 'rounded border border-[var(--th-hex-line)]',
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
