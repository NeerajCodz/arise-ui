import { cn } from "@/lib/utils";
import * as React from "react";
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { ghostEffectsClass, type GhostEffects } from "./_effects";

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot> & { effects?: GhostEffects }
>(({ className, effects = "on", ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(ghostEffectsClass(effects),
      progressFamilyTrackClasses(props.asChild, "relative h-2 w-full overflow-hidden rounded-full bg-[var(--gh-surface)]/50"),
      className
    )}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-[var(--gh-text)] transition-all"
      />
    ))}
  </ProgressRoot>
))
Progress.displayName = ProgressRoot.displayName

export { Progress };
