import { shapeFrameClass } from "../_shared/shape-frame";
import { honeyBadgeVariant } from "./_panel-paint";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeFrame = "cyber-shape-frame-after [--cyber-cut-tl:5px] [--cyber-cut-tr:0px] [--cyber-cut-br:5px] [--cyber-cut-bl:0px]";

const badgeVariants = cva(
  `${badgeFrame} [--cyber-border-width:1px] inline-flex items-center px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-[-2px] forced-colors:focus-visible:[outline-color:Highlight] uppercase tracking-wider font-display`,
  {
    variants: {
      variant: {
        default:
          "[--cyber-border-color:transparent] bg-[color-mix(in_srgb,var(--hc-accent)_40%,var(--hc-accent-bright))] text-black hover:brightness-110",
        secondary:
          "bg-[var(--hc-surface)] text-[var(--hc-text,var(--hc-text-primary))] hover:bg-[var(--hc-surface)]/80 [--cyber-border-color:color-mix(in_srgb,var(--hc-border)_40%,var(--hc-text,var(--hc-accent-bright)))]",
        destructive:
          "[--cyber-border-color:transparent] bg-destructive text-black hover:brightness-110",
        outline: "text-[var(--hc-text,var(--hc-text-primary))] [--cyber-border-color:color-mix(in_srgb,var(--hc-accent)_40%,var(--hc-text,var(--hc-accent-bright)))]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant: requestedVariant, style, ...props }: BadgeProps) {
  const variant = honeyBadgeVariant(requestedVariant);
  return (
    <div
      className={cn(badgeVariants({ variant }).replace(badgeFrame, shapeFrameClass(style, badgeFrame)), className)}
      style={style}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
