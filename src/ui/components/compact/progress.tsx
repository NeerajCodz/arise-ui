import { cn } from '@/lib/utils';
import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';

// Compact keeps its narrow native rail and authored accent, but opaque
// provider palettes can mirror the same color into its quiet track and fill.
// Use the existing paired foreground and qualified ring only on the stock
// passive native rail. Caller/Slot, custom and translucent paint remain owned.
const stockVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);
const stockTrack = 'relative [:where(&)]:h-4 w-full overflow-hidden [:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid]';
const quietTrack = '[:where(&)]:[background-color:color-mix(in_srgb,var(--df-accent-foreground,var(--cp-bg,#0a0e14))_85%,var(--cp-bg,#0a0e14))]';
const trackEdge = '[:where(&)]:[border-color:var(--df-ring,var(--cp-border,#1e293b))]';
const forcedTrack = 'forced-colors:[:where(&)]:[background-color:Canvas] forced-colors:[:where(&)]:[border-color:CanvasText]';
const legacyTrack = 'relative h-4 w-full overflow-hidden bg-[var(--cp-bg)] border border-[var(--cp-border)] ';

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot>
>(({ className, ...props }, ref) => {
  const { variant, visualType, uiType, type } = props as typeof props & { variant?: string; visualType?: string; uiType?: string; type?: string };
  const stock = !props.asChild && props.dangerouslySetInnerHTML == null &&
    (props.role == null || props.role === 'progressbar') && props.tabIndex == null && !props.onClick && !props.onKeyDown &&
    (visualType ?? uiType ?? type ?? 'default') === 'default' && (variant == null || stockVariants.has(variant));
  return (
    <ProgressRoot
      ref={ref}
      className={cn(
        progressFamilyTrackClasses(props.asChild, stock ? stockTrack : legacyTrack),
        stock && quietTrack, stock && trackEdge, stock && forcedTrack,
        className
      )}
      style={{ borderRadius: '2px' } as React.CSSProperties}
      {...props}
    >
      {progressFamilyChildren(props, (
        <ProgressIndicatorBase
          className="h-full w-full flex-1 bg-[var(--cp-accent)] transition-all"
        />
      ))}
    </ProgressRoot>
  );
});
Progress.displayName = ProgressRoot.displayName;

export { Progress };
