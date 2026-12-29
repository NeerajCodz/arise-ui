import * as React from 'react';
import { ProgressPrimitive } from '../_base/progress';
import { cn } from '@/lib/utils';
import { getNeonGlow, type NeonEffects } from './_effects';

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & { effects?: NeonEffects }
>(({ className, value, effects = true, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      'relative h-4 w-full overflow-hidden rounded-none border-2 border-[var(--ne-primary)] bg-[var(--ne-bg)]',
      getNeonGlow(effects),
      className
    )}
    {...props}
  >
    <ProgressPrimitive.Indicator
      className={cn(
        'h-full w-full flex-1 bg-[var(--ne-primary)] transition-all',
        getNeonGlow(effects)
      )}
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
    />
  </ProgressPrimitive.Root>
));
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
