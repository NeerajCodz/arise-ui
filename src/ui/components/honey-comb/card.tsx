import { shapeFrameClass } from "../_shared/shape-frame";
import { honeyCardType, honeyCardPaint, honeyCardHasGrid, honeyPanelGrid } from "./_panel-paint";
import type { CardType } from "../../types/components/card";

import * as React from "react";

import { cn } from "@/lib/utils";
import { hexGridPattern } from "./_effects";

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { type?: CardType; uiType?: string; visualType?: string }
>(({ className, style, type, uiType, visualType, ...props }, ref) => {
  const resolvedType = honeyCardType(visualType ?? uiType ?? type);
  return (
  <div
    ref={ref}
    data-type={resolvedType}
    className={cn(
      shapeFrameClass(style, "cyber-shape-frame-after [--cyber-cut-tl:20px] [--cyber-cut-tr:0px] [--cyber-cut-br:20px] [--cyber-cut-bl:0px]"),
      "rounded-none relative overflow-hidden",
      resolvedType !== 'elevated' && resolvedType !== 'ghost' && resolvedType !== 'flat' && resolvedType !== 'outline' && "shadow-sm",
      honeyCardPaint(resolvedType),
      className
    )}
    style={{
      backgroundImage: honeyCardHasGrid(resolvedType) ? honeyPanelGrid(hexGridPattern) : undefined,
      backgroundSize: "60px 104px",
      backgroundPosition: "0 0, 30px 52px",
      ...style,
    }}
    {...props}
  />
)
})
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6 border-b border-[color:color-mix(in_srgb,var(--hc-border)_40%,var(--hc-text,var(--hc-accent-bright)))] bg-transparent", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("text-2xl font-semibold leading-none tracking-tight font-display text-current uppercase", className)}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-current font-body", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-6 relative z-10", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0 relative z-10", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }
