import * as React from "react";
import { MenubarPrimitive } from '../_base/menubar';
import { Check, ChevronRight, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { overlayFrame } from '../_shared/overlay-frame';

// The compact bar keeps visibly deeper cuts than its popup shells.
const menubarEdge = '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]';
const menubarItemFocus = 'focus:[outline:2px_solid_var(--hc-text,var(--hc-text-primary,var(--color-foreground)))] focus:[outline-offset:-2px] forced-colors:focus:[outline-color:Highlight]';
const menubarOpen = '[&[data-state=open]:not(:focus)]:[outline:1px_solid_var(--hc-text,var(--hc-text-primary,var(--color-foreground)))] [&[data-state=open]:not(:focus)]:[outline-offset:-1px] forced-colors:[&[data-state=open]:not(:focus)]:[outline-color:Highlight]';


const Menubar = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <MenubarPrimitive.Root
    ref={ref}
    className={cn(
      overlayFrame(props, className, menubarEdge),
      "[--cyber-cut-tl:10px] [--cyber-cut-tr:10px] [--cyber-cut-br:10px] [--cyber-cut-bl:10px] flex h-10 items-center space-x-1 bg-[var(--hc-surface)] p-1",
      className
    )}
    {...props}
  />
))
Menubar.displayName = MenubarPrimitive.Root.displayName

const MenubarMenu = MenubarPrimitive.Menu
const MenubarGroup = MenubarPrimitive.Group
const MenubarPortal = MenubarPrimitive.Portal
const MenubarSub = MenubarPrimitive.Sub
const MenubarRadioGroup = MenubarPrimitive.RadioGroup

const MenubarTrigger = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <MenubarPrimitive.Trigger
    ref={ref}
    className={cn(
      menubarItemFocus,
      menubarOpen,
      "flex cursor-default select-none items-center px-3 py-1.5 text-sm font-medium outline-none focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[state=open]:bg-[var(--hc-hex-hover)] data-[state=open]:text-[var(--hc-accent-bright)] font-display uppercase tracking-wider [clip-path:polygon(10%_0,100%_0,100%_100%,0_100%,0_10%)]",
      className
    )}
    {...props}
  />
))
MenubarTrigger.displayName = MenubarPrimitive.Trigger.displayName

const MenubarContent = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Content>
>(({ className, align = "start", alignOffset = -4, sideOffset = 8, ...props }, ref) => (
  <MenubarPrimitive.Portal>
    <MenubarPrimitive.Content
      ref={ref}
      align={align}
      alignOffset={alignOffset}
      sideOffset={sideOffset}
      className={cn(
        overlayFrame(props, className, menubarEdge),
        "[--cyber-cut-tl:6px] [--cyber-cut-tr:6px] [--cyber-cut-br:6px] [--cyber-cut-bl:6px] z-50 min-w-[12rem] overflow-hidden bg-[var(--hc-surface)] p-1 text-[var(--hc-text)] shadow-md data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  </MenubarPrimitive.Portal>
))
MenubarContent.displayName = MenubarPrimitive.Content.displayName

const MenubarItem = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Item> & {
    inset?: boolean
  }
>(({ className, inset, ...props }, ref) => (
  <MenubarPrimitive.Item
    ref={ref}
    className={cn(
      menubarItemFocus,
      "relative flex cursor-default select-none items-center px-2 py-1.5 text-sm outline-none focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]",
      inset && "pl-8",
      className
    )}
    {...props}
  />
))
MenubarItem.displayName = MenubarPrimitive.Item.displayName

const MenubarCheckboxItem = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <MenubarPrimitive.CheckboxItem
    ref={ref}
    className={cn(
      menubarItemFocus,
      "relative flex cursor-default select-none items-center py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]",
      className
    )}
    checked={checked}
    {...props}
  >
    {props.asChild ? children : <>
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <MenubarPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </MenubarPrimitive.ItemIndicator>
    </span>
    {children}
    </>}
  </MenubarPrimitive.CheckboxItem>
))
MenubarCheckboxItem.displayName = MenubarPrimitive.CheckboxItem.displayName

const MenubarRadioItem = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <MenubarPrimitive.RadioItem
    ref={ref}
    className={cn(
      menubarItemFocus,
      "relative flex cursor-default select-none items-center py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]",
      className
    )}
    {...props}
  >
    {props.asChild ? children : <>
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <MenubarPrimitive.ItemIndicator>
        <Circle className="h-2 w-2 fill-current" />
      </MenubarPrimitive.ItemIndicator>
    </span>
    {children}
    </>}
  </MenubarPrimitive.RadioItem>
))
MenubarRadioItem.displayName = MenubarPrimitive.RadioItem.displayName

const MenubarLabel = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Label> & {
    inset?: boolean
  }
>(({ className, inset, ...props }, ref) => (
  <MenubarPrimitive.Label
    ref={ref}
    className={cn(
      "px-2 py-1.5 text-sm font-semibold font-display uppercase tracking-wider text-[var(--hc-muted)]",
      inset && "pl-8",
      className
    )}
    {...props}
  />
))
MenubarLabel.displayName = MenubarPrimitive.Label.displayName

const MenubarSeparator = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <MenubarPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-[var(--hc-border)]", className)}
    {...props}
  />
))
MenubarSeparator.displayName = MenubarPrimitive.Separator.displayName

const MenubarShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      "ml-auto text-xs tracking-widest text-muted-foreground",
      className
    )}
    {...props}
  />
)
MenubarShortcut.displayName = "MenubarShortcut"

const MenubarSubTrigger = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.SubTrigger> & {
    inset?: boolean
  }
>(({ className, inset, children, ...props }, ref) => (
  <MenubarPrimitive.SubTrigger
    ref={ref}
    className={cn(
      menubarItemFocus,
      menubarOpen,
      "flex cursor-default select-none items-center px-2 py-1.5 text-sm outline-none focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[state=open]:bg-[var(--hc-hex-hover)] data-[state=open]:text-[var(--hc-accent-bright)] [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]",
      inset && "pl-8",
      className
    )}
    {...props}
  >
    {props.asChild ? children : <>
    {children}
    <ChevronRight className="ml-auto h-4 w-4" />
    </>}
  </MenubarPrimitive.SubTrigger>
))
MenubarSubTrigger.displayName = MenubarPrimitive.SubTrigger.displayName

const MenubarSubContent = React.forwardRef<
  React.ComponentRef<typeof MenubarPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.SubContent>
>(({ className, ...props }, ref) => (
  <MenubarPrimitive.SubContent
    ref={ref}
    className={cn(
      overlayFrame(props, className, menubarEdge),
      "[--cyber-cut-tl:6px] [--cyber-cut-tr:6px] [--cyber-cut-br:6px] [--cyber-cut-bl:6px] z-50 min-w-[8rem] overflow-hidden bg-[var(--hc-surface)] p-1 text-[var(--hc-text)] shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 motion-reduce:animate-none",
      className
    )}
    {...props}
  />
))
MenubarSubContent.displayName = MenubarPrimitive.SubContent.displayName

export {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
  MenubarSeparator,
  MenubarLabel,
  MenubarCheckboxItem,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarPortal,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarGroup,
  MenubarSub,
  MenubarShortcut,
}
