"use client"

import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import { shouldUseShapeFrame } from '../_shared/shape-frame';
import * as React from "react";
import { TogglePrimitive } from '../_base/toggle';
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const toggleVariants = cva(
  "inline-flex items-center justify-center text-sm font-medium ring-offset-background transition-colors hover:bg-muted hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent)] disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-[var(--hc-accent)] data-[state=on]:text-black bg-[var(--hc-surface)] border border-[var(--hc-border)] text-[var(--hc-text-primary)] hover:bg-[var(--hc-hex-hover)] font-display uppercase tracking-wider",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-10 px-3",
        sm: "h-9 px-2.5",
        lg: "h-11 px-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export const toggleShapeClass = (style?: React.CSSProperties, asChild = false) =>
  shouldUseShapeFrame(style, asChild) ? 'cyber-shape-frame border-0 focus-visible:outline-none [--cyber-cut-tl:5px] [--cyber-cut-tr:0px] [--cyber-cut-br:5px] [--cyber-cut-bl:0px] [--cyber-border-color:var(--hc-border)] [--cyber-border-width:1px] [--cyber-focus-color:var(--hc-accent-bright)] [--cyber-focus-width:3px] data-[state=on]:[--cyber-focus-color:var(--hc-bg)]' : undefined;

const Toggle = React.forwardRef<
  React.ComponentRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, visualType, variant, size, style, ...props }, ref) => (
  <TogglePrimitive.Root
    ref={ref}
    className={cn(toggleVariants({ variant: resolveToggleStructure(visualType, variant), size }), toggleShapeClass(style, props.asChild), className)}
    style={style}
    {...props}
  />
))
Toggle.displayName = TogglePrimitive.Root.displayName

export { Toggle, toggleVariants }
