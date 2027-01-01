import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from '@/lib/utils';

// The Large family is a thick capsule. Its old border-colored quiet rail
// was too close to its accent in every opaque stock palette. Keep that
// accent and tint the quiet channel with the provider's paired ink.
const stockRail = cn(
  '[:where(&)]:relative [:where(&)]:h-6 [:where(&)]:w-full [:where(&)]:overflow-hidden [:where(&)]:rounded-full',
  '[:where(&)]:[background-color:color-mix(in_srgb,var(--df-accent-foreground,var(--lg-border,#475569))_85%,var(--lg-border,#475569))]',
  '[:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid] [:where(&)]:[border-color:var(--df-ring,var(--lg-border,#475569))]',
  'forced-colors:[:where(&)]:[background-color:Canvas] forced-colors:[:where(&)]:[border-color:CanvasText]'
);
const legacyRail = 'relative h-6 w-full overflow-hidden rounded-full bg-[var(--lg-border)]';
const opaqueStockVariants = new Set(['default', 'primary', 'secondary', 'accent', 'neutral', 'inverse', 'success', 'warning', 'destructive', 'info']);

type LargeProgressProps=React.ComponentPropsWithoutRef<typeof ProgressRoot> & { variant?: string };

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  LargeProgressProps
>(({ className, ...props }, ref) => {
  // Caller-owned Slot/raw hosts and translucent/custom palettes retain
  // their existing presentation. Ordinary stock geometry is a weak default.
  const stock = !props.asChild && props.dangerouslySetInnerHTML == null && (props.variant == null || opaqueStockVariants.has(props.variant));
  return (
    <ProgressRoot
      ref={ref}
      className={cn(stock ? stockRail : progressFamilyTrackClasses(props.asChild, legacyRail), className)}
      {...props}
    >
      {progressFamilyChildren(props, (
        <ProgressIndicatorBase
          className={cn('h-full w-full flex-1 bg-[var(--lg-accent)]',
            stock ? 'transition-transform motion-reduce:transition-none forced-colors:transition-none' : 'transition-all')}
        />
      ))}
    </ProgressRoot>
  );
});
Progress.displayName = ProgressRoot.displayName;

export { Progress };
