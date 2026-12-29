import * as React from 'react';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';
import { KbdBase } from '../_base/kbd';
import { shouldUseShapeFrame } from '../_shared/shape-frame';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
  effects?: QuantumGateEffects;
}

const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, style, effects = 'on', ...props }, ref) => {
    const framed = shouldUseShapeFrame(style);
    return (
      <KbdBase
        className={cn(quantumGateEffectsClass(effects), 
          'pointer-events-none inline-flex h-5 select-none items-center gap-1 bg-[var(--qg-surface)] px-1.5 font-sans text-[10px] font-medium text-[var(--text-muted)] opacity-100',
          framed ? 'cyber-shape-frame [--cyber-cut-tl:2px] [--cyber-cut-tr:0px] [--cyber-cut-br:2px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--qg-border)]' : 'rounded border border-[var(--qg-border)]',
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
