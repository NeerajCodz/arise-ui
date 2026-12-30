"use client"

import * as React from "react";
import { ProgressRoot, ProgressIndicatorBase } from '../_base/progress';
import { cn } from "@/lib/utils";

const Progress = React.forwardRef<
  React.ComponentRef<typeof ProgressRoot>,
  React.ComponentPropsWithoutRef<typeof ProgressRoot>
>(({ className, style, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    className={cn(
      "relative h-4 w-full overflow-hidden bg-[var(--hc-surface)] cyber-shape-frame-after [--cyber-cut-tl:5px] [--cyber-cut-tr:0px] [--cyber-cut-br:5px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--hc-border)]",
      className
    )}
    style={style}
    {...props}
  >
    <ProgressIndicatorBase
      className="h-full w-full flex-1 bg-[var(--hc-accent)] transition-transform motion-reduce:transition-none"
    />
  </ProgressRoot>
))
Progress.displayName = ProgressRoot.displayName

export { Progress }
