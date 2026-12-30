import { cn } from '@/lib/utils';
import * as React from 'react';
import { ProgressRoot, ProgressIndicatorBase } from '../_base/progress';

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot>
>(({ className, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      'relative h-4 w-full overflow-hidden bg-[var(--ac-bg)] cyber-shape-frame-after [--cyber-cut-tl:3px] [--cyber-cut-tr:3px] [--cyber-cut-br:3px] [--cyber-cut-bl:3px] [--cyber-border-width:1px] [--cyber-border-color:var(--ac-border)]',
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
