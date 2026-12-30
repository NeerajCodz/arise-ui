"use client"

import * as React from "react";
import { NavigationMenuPrimitive } from '../_base/navigation-menu';
import { cva } from "class-variance-authority";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { shouldUseShapeFrame } from "../_shared/shape-frame";

const NavigationMenu = React.forwardRef<
  React.ComponentRef<typeof NavigationMenuPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Root>
>(({ className, ...props }, ref) => (
  <NavigationMenuPrimitive.Root
    ref={ref}
    className={cn(
      "relative z-10 flex max-w-max flex-1 items-center justify-center",
      className
    )}
    {...props}
  />
))
NavigationMenu.displayName = NavigationMenuPrimitive.Root.displayName

const NavigationMenuList = React.forwardRef<
  React.ComponentRef<typeof NavigationMenuPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.List>
>(({ className, ...props }, ref) => (
  <NavigationMenuPrimitive.List
    ref={ref}
    className={cn(
      "group flex flex-1 list-none items-center justify-center space-x-1",
      className
    )}
    {...props}
  />
))
NavigationMenuList.displayName = NavigationMenuPrimitive.List.displayName

const navigationMenuTriggerStyle = cva(
  "group inline-flex h-10 w-max items-center justify-center bg-[var(--hc-surface)] px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--hc-hex-hover)] hover:text-[var(--hc-accent)] focus:bg-[var(--hc-hex-active)] focus:text-[var(--hc-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent-bright)] disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-[var(--hc-hex-active)]/50 data-[state=open]:bg-[var(--hc-hex-active)]/50 font-display uppercase tracking-wider text-[var(--hc-text-primary)]"
)

const NavigationMenuTrigger = React.forwardRef<
  React.ComponentRef<typeof NavigationMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Trigger>
>(({ className, children, style, asChild, ...props }, ref) => (
  <NavigationMenuPrimitive.Trigger
    ref={ref}
    asChild={asChild}
    className={cn(
      navigationMenuTriggerStyle(),
      shouldUseShapeFrame(style, asChild)
        ? "cyber-shape-frame [--cyber-cut-tl:5px] [--cyber-cut-tr:0px] [--cyber-cut-br:5px] [--cyber-cut-bl:0px] [--cyber-border-width:0px] [--cyber-focus-width:2px] [--cyber-focus-color:var(--hc-accent-bright)]"
        : "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent-bright)]",
      className
    )}
    style={style}
    {...props}
  >
    {asChild ? children : (
      <>
        {children}
        {" "}
        <ChevronDown
          className="relative top-[1px] ml-1 h-3 w-3 transition duration-200 group-data-[state=open]:rotate-180 opacity-50 text-[var(--hc-accent)]"
          aria-hidden="true"
        />
      </>
    )}
  </NavigationMenuPrimitive.Trigger>
))
NavigationMenuTrigger.displayName = NavigationMenuPrimitive.Trigger.displayName

const NavigationMenuContent = React.forwardRef<
  React.ComponentRef<typeof NavigationMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Content>
>(({ className, style, asChild, ...props }, ref) => (
  <NavigationMenuPrimitive.Content
    ref={ref}
    asChild={asChild}
    className={cn(
      "left-0 top-0 w-full data-[motion^=from-]:animate-in data-[motion^=to-]:animate-out data-[motion^=from-]:fade-in data-[motion^=to-]:fade-out data-[motion=from-end]:slide-in-from-right-52 data-[motion=from-start]:slide-in-from-left-52 data-[motion=to-end]:slide-out-to-right-52 data-[motion=to-start]:slide-out-to-left-52 md:absolute md:w-auto font-body bg-[var(--hc-bg)] text-[var(--hc-text-primary)]",
      shouldUseShapeFrame(style, asChild) &&
        "cyber-shape-frame p-3 [--cyber-cut-tl:10px] [--cyber-cut-tr:0px] [--cyber-cut-br:10px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--hc-border)] [.arise-honey-nav-viewport_&]:[--cyber-border-width:0px] [.arise-honey-nav-viewport_&]:[--cyber-cut-tl:0px] [.arise-honey-nav-viewport_&]:[--cyber-cut-br:0px]",
      className
    )}
    style={style}
    {...props}
  />
))
NavigationMenuContent.displayName = NavigationMenuPrimitive.Content.displayName

const NavigationMenuLink = NavigationMenuPrimitive.Link

const NavigationMenuViewport = React.forwardRef<
  React.ComponentRef<typeof NavigationMenuPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Viewport>
>(({ className, style, asChild, ...props }, ref) => (
  <div className="absolute left-0 top-full flex justify-center">
    <NavigationMenuPrimitive.Viewport
      className={cn(
        "arise-honey-nav-viewport origin-top-center relative mt-1.5 h-[var(--radix-navigation-menu-viewport-height)] w-full overflow-hidden text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-90 md:w-[var(--radix-navigation-menu-viewport-width)] bg-[var(--hc-bg)]",
        shouldUseShapeFrame(style, asChild)
          ? "cyber-shape-frame [--cyber-cut-tl:10px] [--cyber-cut-tr:0px] [--cyber-cut-br:10px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--hc-border)]"
          : "border border-[var(--hc-border)]",
        className
      )}
      ref={ref}
      asChild={asChild}
      style={style}
      {...props}
    />
  </div>
))
NavigationMenuViewport.displayName =
  NavigationMenuPrimitive.Viewport.displayName

const NavigationMenuIndicator = React.forwardRef<
  React.ComponentRef<typeof NavigationMenuPrimitive.Indicator>,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Indicator>
>(({ className, ...props }, ref) => (
  <NavigationMenuPrimitive.Indicator
    ref={ref}
    className={cn(
      "top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden data-[state=visible]:animate-in data-[state=hidden]:animate-out data-[state=hidden]:fade-out data-[state=visible]:fade-in",
      className
    )}
    {...props}
  >
    <div className="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm bg-[var(--hc-border)] shadow-md" />
  </NavigationMenuPrimitive.Indicator>
))
NavigationMenuIndicator.displayName =
  NavigationMenuPrimitive.Indicator.displayName

export {
  navigationMenuTriggerStyle,
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuContent,
  NavigationMenuTrigger,
  NavigationMenuLink,
  NavigationMenuIndicator,
  NavigationMenuViewport,
}
import { NavigationMenuItem as NavigationMenuPrimitiveItem } from '../_base/navigation-menu';
const NavigationMenuItem = NavigationMenuPrimitiveItem
