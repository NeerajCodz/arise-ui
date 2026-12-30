import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';
import { tacticalHudEffectsClass, type TacticalHudEffects, bracketsStyle } from './_effects';


const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot> & { effects?: TacticalHudEffects }
>(({ className, effects = 'on', style, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(tacticalHudEffectsClass(effects), 
      progressFamilyTrackClasses(props.asChild, 'relative h-4 w-full overflow-hidden bg-[var(--th-surface)]/50'),
      className
    )}
    style={{ ...bracketsStyle, '--corner': '4px', '--width': '1px', '--pip': '0px', ...style } as React.CSSProperties}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-[var(--th-primary)] transition-all"
      />
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
