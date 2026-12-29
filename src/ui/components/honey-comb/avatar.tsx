"use client"

import * as React from "react";
import { AvatarPrimitive } from '../_base/avatar';
import { cn } from "@/lib/utils";
import { shouldUseShapeFrame } from "../_shared/shape-frame";

const Avatar = React.forwardRef<
  React.ComponentRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, style, asChild, ...props }, ref) => {
  const framed = shouldUseShapeFrame(style, asChild);
  return (
    <AvatarPrimitive.Root
      ref={ref}
      asChild={asChild}
      className={cn(
        "relative flex h-10 w-10 shrink-0 overflow-hidden",
        framed && "cyber-shape-frame cyber-shape-hex-flat [--cyber-border-width:1px] [--cyber-border-color:var(--hc-border)]",
        className
      )}
      style={framed ? style : {
        clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)",
        ...style
      }}
      {...props}
    />
  );
})
Avatar.displayName = AvatarPrimitive.Root.displayName

const AvatarImage = React.forwardRef<
  React.ComponentRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square h-full w-full", className)}
    {...props}
  />
))
AvatarImage.displayName = AvatarPrimitive.Image.displayName

const AvatarFallback = React.forwardRef<
  React.ComponentRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center bg-[var(--hc-surface)] text-[var(--hc-accent)] font-display",
      className
    )}
    {...props}
  />
))
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName

export { Avatar, AvatarImage, AvatarFallback }
