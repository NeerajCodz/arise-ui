import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';
import { holoFrameEffectsClass, type HoloFrameEffects } from './_effects';

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot> & { effects?: HoloFrameEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(holoFrameEffectsClass(effects), 
      progressFamilyTrackClasses(props.asChild, 'relative h-4 w-full overflow-hidden bg-[var(--hf-bg)] border border-[var(--hf-border-dim)] '),
      className
    )}
    style={{ } as React.CSSProperties}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-[var(--hf-border-main)] transition-all"
      />
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
