"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { createHandler } from "../core/create-handler";
import type { BaseUIProps } from "../types/common";

export interface SwitchProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
    version?: BaseUIProps["version"];
    variant?: BaseUIProps["variant"];
    effects?: string;
}

const SwitchHandler = createHandler<SwitchProps & BaseUIProps>({
  componentName: "switch",
  exportName: "Switch"
});

const Switch = React.forwardRef<React.ComponentRef<typeof SwitchPrimitive.Root>, SwitchProps & BaseUIProps>(
  ({ animated = true, asChild, ...props }, ref) => (
    <SwitchHandler
      {...props}
      ref={ref}
      asChild={asChild}
      data-arise-switch-motion={asChild ? undefined : animated ? 'auto' : 'static'}
    />
  )
);

Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
export default Switch;
export type { BaseUIProps };
