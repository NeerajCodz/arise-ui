"use client";

import * as React from "react";
import * as TogglePrimitive from "@radix-ui/react-toggle";
import { createHandler } from "../core/create-handler";
import { resolveToggleHandlerUiType } from "../components/_shared/toggle-structure";
import type { BaseUIProps } from "../types/common";

export interface ToggleProps
  extends React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> {
    version?: BaseUIProps["version"];
    variant?: BaseUIProps["variant"];
    effects?: string;
    size?: "default" | "sm" | "lg";
    uiType?: BaseUIProps["uiType"];
}

const ToggleHandler = createHandler<ToggleProps & BaseUIProps>({
  componentName: "toggle",
  exportName: "Toggle"
});

const Toggle = React.forwardRef<
  React.ComponentRef<typeof ToggleHandler>,
  React.ComponentPropsWithoutRef<typeof ToggleHandler>
>(({ uiType, variant, ...props }, ref) => (
  <ToggleHandler
    ref={ref}
    variant={variant}
    uiType={resolveToggleHandlerUiType(uiType, variant, props.type)}
    {...props}
  />
));

Toggle.displayName = TogglePrimitive.Root.displayName;

export { Toggle };
export default Toggle;
export type { BaseUIProps };
