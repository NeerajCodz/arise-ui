import { cn } from '@/lib/utils';
import * as React from 'react';
import { KbdBase } from '../_base/kbd';
import { shouldUseShapeFrame } from '../_shared/shape-frame';
import { energyShieldEffectsClass, type EnergyShieldEffects } from './_effects';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
  effects?: EnergyShieldEffects;
}

const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, style, effects = 'on', ...props }, ref) => {
    const framed = shouldUseShapeFrame(style);
    return (
      <KbdBase
        className={cn(energyShieldEffectsClass(effects), 
          'pointer-events-none inline-flex h-5 select-none items-center gap-1 bg-[var(--es-surface)] px-1.5 font-mono text-[10px] font-medium text-[var(--text-muted)] opacity-100',
          framed ? 'cyber-shape-frame [--cyber-cut-tl:2px] [--cyber-cut-tr:2px] [--cyber-cut-br:2px] [--cyber-cut-bl:2px] [--cyber-border-width:1px] [--cyber-border-color:var(--es-hex-line)]' : 'rounded border border-[var(--es-hex-line)]',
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
