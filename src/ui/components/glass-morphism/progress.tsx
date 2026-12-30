import * as React from "react";
import { progressFamilyChildren, progressFamilyTrackClasses, ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from "@/lib/utils";
import { glassEffectsClass, type GlassEffects } from "./_effects";

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot> & {
    effects?: GlassEffects
  }
>(({ className, effects = "on", ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      progressFamilyTrackClasses(props.asChild, "relative h-4 w-full overflow-hidden rounded-full bg-[var(--gl-glass-bg)]/30 border border-[var(--gl-glass-border)]/20"),
      progressFamilyTrackClasses(props.asChild, glassEffectsClass(effects)),
      className
    )}
    {...props}
  >
    {progressFamilyChildren(props, (
      <ProgressIndicatorBase
        className="h-full w-full flex-1 bg-[var(--df-accent)] transition-all"
      />
    ))}
  </ProgressRoot>
))
Progress.displayName = ProgressRoot.displayName

export { Progress }
