import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';
import { getNeonGlow, type NeonEffects } from './_effects';

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot> & { effects?: NeonEffects }
>(({ className, effects = true, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      progressFamilyTrackClasses(props.asChild, 'relative h-4 w-full overflow-hidden rounded-none border-2 border-[var(--ne-primary)] bg-[var(--ne-bg)]'),
      getNeonGlow(effects),
      className
    )}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className={cn(
          'h-full w-full flex-1 bg-[var(--ne-primary)] transition-all',
          getNeonGlow(effects)
        )}
      />
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
