"use client";

import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Circle } from "lucide-react";
import { createHandler } from "../core/create-handler";
import { useVersion } from "../core/version-context";
import { isNativeButtonType } from "../components/_base/button-native-type";
import type { BaseUIProps } from "../types/common";

export interface RadioGroupProps extends React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> {
  version?: BaseUIProps["version"];
  variant?: BaseUIProps["variant"];
  effects?: string;
}

const RadioGroupItemHandler = createHandler<React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & BaseUIProps>({
  componentName: "radio-group",
  exportName: "RadioGroupItem"
});

const RadioGroupContext = React.createContext<{
  version?: BaseUIProps['version'];
  variant?: BaseUIProps['variant'];
  effects?: string;
}>({});

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  RadioGroupProps
>(({ className, version = "default", variant = "default", effects, ...props }, ref) => {
  return (
    <RadioGroupContext.Provider value={{ version, variant, effects }}>
      <RadioGroupPrimitive.Root
        className={`grid gap-2 ${className || ""}`}
        {...props}
        ref={ref}
      />
    </RadioGroupContext.Provider>
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(RadioGroupContext);
  const { version: globalVersion } = useVersion();
  const { uiType, visualType } = props as typeof props & { uiType?: string; visualType?: string };
  const inheritedVersion = context.version === undefined ? globalVersion || 'default' : context.version;
  const resolvedVersion = props.version === undefined ? inheritedVersion : props.version;
  // A native HTML type is independent of an explicitly supplied visual alias.
  // Only Energy's eligible native default receives this private marker.
  const nativeEnergyDefault = resolvedVersion === 'energy-shield' && isNativeButtonType(props.type) &&
    uiType == null && visualType == null && !props.asChild && props.dangerouslySetInnerHTML == null;
  return (
    <RadioGroupItemHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
      {...(nativeEnergyDefault ? { __ariseEnergyRadioNativeTypeDefault: true } : {})}
    >
      {props.asChild ? props.children : <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <Circle className="h-2.5 w-2.5 fill-current text-current" />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupItemHandler>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

const RadioGroupExport = Object.assign(RadioGroup, {
  Item: RadioGroupItem,
});

export { RadioGroupExport as RadioGroup, RadioGroupItem };
export default RadioGroupExport;


export type { BaseUIProps };
