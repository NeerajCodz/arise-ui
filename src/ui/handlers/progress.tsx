"use client";

import * as React from "react";
import { ProgressRoot, type ProgressRootProps } from "../components/_base/progress";
import { createHandler } from "../core/create-handler";
import type { BaseUIProps } from "../types/common";

export interface ProgressProps
  extends ProgressRootProps {
  version?: BaseUIProps["version"];
  variant?: BaseUIProps["variant"];
  effects?: string;
}

const ProgressHandler = createHandler<ProgressProps & BaseUIProps>({
  componentName: "progress",
  exportName: "Progress"
});

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressRoot>,
  ProgressProps
>(({ className, value, ...props }, ref) => (
  <ProgressHandler
    ref={ref}
    className={className}
    value={value}
    {...props}
  />
));
Progress.displayName = ProgressRoot.displayName;

export { Progress };
export default Progress;


export type { BaseUIProps };
