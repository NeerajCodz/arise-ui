import * as React from "react";
import { ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from "@/lib/utils";

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot>
>(({ className, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      "relative h-2 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]",
      className
    )}
    {...props}
  >
    <ProgressIndicatorBase
      className="h-full w-full flex-1 bg-[var(--pd-accent)] transition-all"
    />
  </ProgressRoot>
))
Progress.displayName = ProgressRoot.displayName

export { Progress }
