import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot>
>(({ className, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      progressFamilyTrackClasses(props.asChild, 'relative h-4 w-full overflow-hidden rounded-[4px] bg-[var(--ra-surface)] border-2 border-[var(--ra-border)]'),
      className
    )}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-[var(--ra-accent)] transition-all shadow-[2px_2px_0_var(--ra-shadow)_inset]"
      />
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
