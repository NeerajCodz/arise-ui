import { shapeFrameClass } from "../_shared/shape-frame";
import { honeyAlertVariant, honeyPanelGrid } from "./_panel-paint";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { hexGridPattern } from "./_effects";

const alertVariants = cva(
  "[--cyber-border-width:1px] relative w-full p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-current font-body bg-[color-mix(in_srgb,var(--hc-bg)_15%,#030608)]",
  {
    variants: {
      variant: {
        default: "text-[var(--hc-text-primary)] [--cyber-border-color:color-mix(in_srgb,var(--hc-border)_40%,var(--hc-text,var(--hc-accent-bright)))]",
        info: "text-[var(--color-accent)] [--cyber-border-color:var(--color-accent)]",
        success: "text-[var(--color-success)] [--cyber-border-color:var(--color-success)]",
        warning: "text-[var(--color-warning)] [--cyber-border-color:var(--color-warning)]",
        destructive: "text-[color-mix(in_srgb,var(--color-destructive)_55%,white)] [--cyber-border-color:color-mix(in_srgb,var(--color-destructive)_55%,white)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, style, ...props }, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(shapeFrameClass(style, "cyber-shape-frame-after [--cyber-cut-tl:10px] [--cyber-cut-tr:0px] [--cyber-cut-br:10px] [--cyber-cut-bl:0px]"), alertVariants({ variant: honeyAlertVariant(variant) }), className)}
    style={{
        backgroundImage: honeyPanelGrid(hexGridPattern),
        backgroundSize: "60px 104px",
        backgroundPosition: "0 0, 30px 52px",
        ...style
    }}
    {...props}
  />
))
Alert.displayName = "Alert"

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn("mb-1 font-medium leading-none tracking-tight font-display text-current uppercase text-lg", className)}
    {...props}
  />
))
AlertTitle.displayName = "AlertTitle"

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm [&_p]:leading-relaxed text-current", className)}
    {...props}
  />
))
AlertDescription.displayName = "AlertDescription"

export { Alert, AlertTitle, AlertDescription }
