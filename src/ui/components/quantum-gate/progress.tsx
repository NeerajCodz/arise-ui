import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';


const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(quantumGateEffectsClass(effects), 
      progressFamilyTrackClasses(props.asChild, 'relative h-4 w-full overflow-hidden bg-(--qg-bg) border border-(--qg-border) '),
      className
    )}
    style={{ } as React.CSSProperties}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-(--qg-iris-1) transition-all"
      />
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
