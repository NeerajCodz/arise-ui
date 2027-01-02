"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { createHandler } from "../core/create-handler";
import { useVersion } from "../core/version-context";
import { isNativeButtonType } from "../components/_base/button-native-type";
import type { BaseUIProps } from "../types/common";

export interface CheckboxProps extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {
  version?: BaseUIProps["version"];
  variant?: BaseUIProps["variant"];
  effects?: string;
}

const CheckboxHandler = createHandler<CheckboxProps & BaseUIProps>({
  componentName: "checkbox",
  exportName: "Checkbox"
});

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(({ className, ...props }, ref) => {
  const { version: globalVersion } = useVersion();
  const { uiType, visualType } = props as typeof props & { uiType?: string; visualType?: string };
  // A real native type is not a visual alias for Ghost's stock Checkbox.
  // Keep every other family's handler dispatch and explicit aliases intact.
  const nativeGhostDefault = (props.version === undefined ? globalVersion || 'default' : props.version) === 'ghost' &&
    isNativeButtonType(props.type) && uiType == null && visualType == null &&
    !props.asChild && props.dangerouslySetInnerHTML == null;
  return (
  <CheckboxHandler ref={ref} className={className} {...props}
    {...(nativeGhostDefault ? { __ariseGhostCheckboxNativeTypeDefault: true } : {})}>
    {props.asChild ? props.children : <CheckboxPrimitive.Indicator
      className={`flex items-center justify-center text-current`}
    >
      <Check className="h-4 w-4" />
    </CheckboxPrimitive.Indicator>}
  </CheckboxHandler>
  );
});
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
export default Checkbox;


export type { BaseUIProps };
