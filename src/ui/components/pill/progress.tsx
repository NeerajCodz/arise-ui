import * as React from 'react';
import { ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot>
>(({ className, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      'relative h-4 w-full overflow-hidden bg-[var(--ac-bg)] border border-[var(--ac-border)] rounded-full',
      className
    )}
    {...props}
  >
    <ProgressIndicatorBase
      className="h-full w-full flex-1 bg-[var(--ac-accent)] transition-transform motion-reduce:transition-none"
    />
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
