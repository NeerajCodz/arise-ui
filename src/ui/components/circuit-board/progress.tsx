import { cn } from '@/lib/utils';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressBase, ProgressIndicatorBase, type ProgressBaseProps } from '@/ui/components/_base/progress';
import * as React from 'react';

const Progress = React.forwardRef<React.ComponentRef<typeof ProgressBase>, ProgressBaseProps>(
  ({ className, ...props }, ref) => (
    <ProgressBase
      ref={ref}
      className={cn(
        // A definite resting height for the empty indicator, below caller utilities.
        progressFamilyTrackClasses(props.asChild, '[:where(&)]:h-4 relative w-full overflow-hidden rounded-none bg-[var(--cb-trace-dim)]/20 border border-[var(--cb-trace-dim)]/50'),
        'forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]',
        className
      )}
      {...props}
    >
      {progressFamilyChildren(props, (
        <ProgressIndicatorBase
          className="h-full w-full flex-1 bg-[var(--cb-trace-lit)] shadow-[0_0_8px_var(--cb-trace-lit)] forced-colors:shadow-none transition-transform motion-reduce:transition-none forced-colors:bg-[Highlight] forced-colors:[forced-color-adjust:none]"
        />
      ))}
    </ProgressBase>
  )
);
Progress.displayName = 'Progress';

export { Progress };
