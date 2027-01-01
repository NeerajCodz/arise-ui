import { cn } from '@/lib/utils';
import * as React from 'react';
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';

// A Data Panel rail is a square telemetry channel, not a colored block.
// The selected opaque variant can assign the same color to --dp-bg and
// --dp-accent. Use its existing paired foreground to tint the quiet channel
// while retaining the authored accent fill and a qualified outside edge.
const quietTrack = '[:where(&)]:[background-color:color-mix(in_srgb,var(--df-accent-foreground,var(--dp-bg,#060810))_85%,var(--dp-bg,#060810))]';
const originalTrack = '[:where(&)]:[background-color:var(--dp-bg)]';
const originalEdge = '[:where(&)]:[border-color:var(--dp-border)]';
const trackEdge = '[:where(&)]:[border-color:var(--df-ring,var(--dp-border,#1e2a44))]';
const forcedTrack = 'forced-colors:[:where(&)]:[background-color:Canvas] forced-colors:[:where(&)]:[border-color:CanvasText]';

type DataPanelProgressProps = React.ComponentPropsWithoutRef<typeof ProgressRoot> & { variant?: string };

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  DataPanelProgressProps
>(({ className, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      progressFamilyTrackClasses(props.asChild, 'relative [:where(&)]:h-4 w-full overflow-hidden'),
      '[:where(&)]:rounded-none [:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid]',
      typeof props.variant === 'string' && props.variant.endsWith('-soft') ? originalTrack : quietTrack,
      typeof props.variant === 'string' && props.variant.endsWith('-soft') ? originalEdge : trackEdge,
      forcedTrack,
      className
    )}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-[var(--dp-accent)] transition-all"
      />
    ))}
  </ProgressRoot>
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
