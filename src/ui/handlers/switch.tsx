"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { createHandler } from "../core/create-handler";
import { useVersion } from "../core/version-context";
import { isNativeButtonType } from "../components/_base/button-native-type";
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
  ({ animated = true, asChild, ...props }, ref) => {
    const { version: globalVersion } = useVersion();
    // Only Ghost separates a real unaliased native HTML type from the
    // historical visual alias. Other families and explicit choices are unchanged.
    const nativeGhostDefault = (props.version ?? globalVersion ?? "default") === "ghost" &&
      isNativeButtonType(props.type) && props.uiType == null &&
      (props as { visualType?: string }).visualType == null &&
      !asChild && props.dangerouslySetInnerHTML == null;
    return (
      <SwitchHandler
        {...props}
        ref={ref}
        asChild={asChild}
        data-arise-switch-motion={asChild ? undefined : animated ? 'auto' : 'static'}
        {...(nativeGhostDefault ? { __ariseGhostNativeTypeDefault: true } : {})}
      />
    );
  }
);

Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
export default Switch;
export type { BaseUIProps };
