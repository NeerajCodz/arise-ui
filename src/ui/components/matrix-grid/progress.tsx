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
      progressFamilyTrackClasses(props.asChild, 'relative h-4 w-full overflow-hidden bg-[var(--mg-surface)] border border-[var(--mg-border)]'),
      className
    )}
    {...props}
  >
    {progressFamilyChildren(props, (
      <>
        <ProgressIndicatorBase
          className="h-full w-full flex-1 bg-[var(--mg-accent)] transition-all shadow-[0_0_10px_var(--mg-accent)]"
        />
        {/* Segment lines overlay */}
        <div className="absolute inset-0 w-full h-full bg-[linear-gradient(90deg,transparent_20%,var(--mg-bg)_20%,var(--mg-bg)_22%,transparent_22%)] bg-[size:10%_100%] pointer-events-none opacity-50" />
      </>
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
