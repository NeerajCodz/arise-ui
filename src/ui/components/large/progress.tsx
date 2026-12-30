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
      'relative h-6 w-full overflow-hidden rounded-full bg-[var(--lg-border)]',
      className
    )}
    {...props}
  >
    <ProgressIndicatorBase
      className="h-full w-full flex-1 bg-[var(--lg-accent)] transition-all"
    />
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
