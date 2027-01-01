import { overlayFrame } from '../_shared/overlay-frame';
import { shouldUseShapeFrame } from '../_shared/shape-frame';
import * as React from "react";
import { DropdownMenuPrimitive } from '../_base/dropdown-menu';
import { Check, ChevronRight, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const DropdownMenu = DropdownMenuPrimitive.Root
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger
const DropdownMenuGroup = DropdownMenuPrimitive.Group
const DropdownMenuPortal = DropdownMenuPrimitive.Portal
const DropdownMenuSub = DropdownMenuPrimitive.Sub
const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup

const DropdownMenuSubTrigger = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean
  }
>(({ className, inset, children, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger
    ref={ref}
    className={cn(
      "flex cursor-default select-none items-center px-2 py-1.5 text-sm outline-none focus:bg-[var(--hc-hex-hover)] data-[state=open]:bg-[var(--hc-hex-hover)] [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)] forced-colors:focus:[outline:2px_solid_Highlight] forced-colors:focus:[outline-offset:-2px]",
      inset && "pl-8",
      className
    )}
    {...props}
  >
    {children}
    <ChevronRight className="ml-auto h-4 w-4" />
  </DropdownMenuPrimitive.SubTrigger>
))
DropdownMenuSubTrigger.displayName =
  DropdownMenuPrimitive.SubTrigger.displayName

const DropdownMenuSubContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.SubContent
    ref={ref}
    className={cn(
      overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]', 1, 'cyber-shape-frame'),
      "[--cyber-cut-tl:6px] [--cyber-cut-tr:6px] [--cyber-cut-br:6px] [--cyber-cut-bl:6px] z-50 min-w-[8rem] overflow-hidden bg-[var(--hc-surface)] p-1 text-[var(--hc-text)] shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 motion-reduce:animate-none",
      className
    )}
    {...props}
  />
))
DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName

const DropdownMenuContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]', 1, 'cyber-shape-frame'),
        "[--cyber-cut-tl:6px] [--cyber-cut-tr:6px] [--cyber-cut-br:6px] [--cyber-cut-bl:6px] z-50 min-w-[8rem] overflow-hidden bg-[var(--hc-surface)] p-1 text-[var(--hc-text)] shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
))
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName

/** Walk CSS/Tailwind syntax only where delimiters can change the selector subject. */
function eachSelectorTopLevel(input: string, visit: (char: string, index: number) => void) {
  let square=0, round=0, quote='';
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='\\'){i++;continue;}
    if(quote){if(c===quote)quote='';continue;}
    if(c==="'"||c==='"'){quote=c;continue;}
    if(c==='['){square++;continue;}
    if(c===']'){square--;continue;}
    if(c==='('){round++;continue;}
    if(c===')'){round--;continue;}
    if(square===0&&round===0)visit(c,i);
  }
}
function honeyBeforeVariant(variant: string) {
  if(variant==='before')return {before:true, retargets:false};
  if(variant==='*'||variant==='**')return {before:false, retargets:true};
  if(variant[0]!=='['||variant.at(-1)!==']')return {before:false,retargets:false};
  const selector=variant.slice(1,-1);
  if(selector.startsWith('@'))return {before:false,retargets:false};
  let host=false, branchHost=false, pseudo=false, before=false, allRetargeted=true;
  const relativeStart=/^[>+~]/.test(selector);
  let relative=relativeStart;
  const finish=()=>{
    before ||= host&&pseudo;
    allRetargeted &&= relative || (branchHost&&!host);
    host=branchHost=pseudo=relative=false;
  };
  eachSelectorTopLevel(selector,(c,i)=>{
    if(c===',')finish();
    else if(/[_\s>+~]/.test(c)||(c==='|'&&(selector[i-1]==='|'||selector[i+1]==='|'))){host=pseudo=false;}
    else if(c==='&'||(c===':'&&/^:(?:is|where)\(&\)/i.test(selector.slice(i)))){host=branchHost=true;}
    else if(host&&c===':'&&/^::?before(?![\w\\-])/i.test(selector.slice(i)))pseudo=true;
  });
  finish();
  return {before,retargets:allRetargeted};
}
function hasCallerHostBefore(token: string) {
  const variants: string[] = [];
  let left=0;
  eachSelectorTopLevel(token,(c,i)=>{
    if(c===':'){variants.push(token.slice(left,i));left=i+1;}
  });
  const ownership=variants.map(honeyBeforeVariant);
  return ownership.some(row=>row.before)&&!ownership.some(row=>row.retargets);
}


const DropdownMenuItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean
    uiType?: string
    visualType?: string
  }
>(({ className, inset, ...props }, ref) => {
  const ownChild = props.asChild && React.isValidElement<{ className?: string; style?: React.CSSProperties }>(props.children)
    ? props.children.props
    : undefined;
  const tokens = cn(className, ownChild?.className).split(/\s+/);
  const customShape = tokens.some(token =>
    /(?:^|:)!?(?:clip-path-|cyber-shape-|border(?:-|!|$)|(?:static|contents)!?$|\[(?:(?:-webkit-)?clip-path:|border(?:-[^:]+)?:))/.test(token)
  );
  const customFocus = [props.style, ownChild?.style].some(style => Object.keys(style ?? {}).some(key =>
    key.startsWith('outline') || key === 'boxShadow')) ||
    tokens.some(token => /(?:^|:)!?(?:outline(?:-|!|$)|ring(?:-|!|$)|\[outline(?:-[^:]+)?:)/.test(token));
  // A recognized caller utility already uses this same pseudo. Leave
  // its shape/content untouched and retain the native focus fallback.
  const callerBefore = tokens.some(hasCallerHostBefore);
  const unstyled = (props.visualType ?? props.uiType) === 'unstyled';
  // An ordinary Slot keeps its existing fill. Explicit caller geometry
  // owns that host instead, including border props on the slotted element.
  const stockShape = !unstyled && !customShape && shouldUseShapeFrame(props.style) && shouldUseShapeFrame(ownChild?.style);
  const framed = stockShape && !props.asChild && !props.disabled && !props.dangerouslySetInnerHTML && !customFocus && !callerBefore;

  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex cursor-default select-none items-center px-2 py-1.5 text-sm transition-colors focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        framed && "arise-honey-dropdown-action",
        !framed && !customFocus && "outline-none forced-colors:focus:[outline:2px_solid_Highlight] forced-colors:focus:[outline-offset:-2px]",
        !framed && stockShape && "[clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]",
        inset && "pl-8",
        className
      )}
      {...props}
    />
  );
})
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName

const DropdownMenuCheckboxItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)] forced-colors:focus:[outline:2px_solid_Highlight] forced-colors:focus:[outline-offset:-2px]",
      className
    )}
    checked={checked}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
))
DropdownMenuCheckboxItem.displayName =
  DropdownMenuPrimitive.CheckboxItem.displayName

const DropdownMenuRadioItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-[var(--hc-hex-hover)] focus:text-[var(--hc-accent-bright)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)] forced-colors:focus:[outline:2px_solid_Highlight] forced-colors:focus:[outline-offset:-2px]",
      className
    )}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Circle className="h-2 w-2 fill-current" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.RadioItem>
))
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName

const DropdownMenuLabel = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn(
      "px-2 py-1.5 text-sm font-semibold font-display uppercase tracking-wider text-[var(--hc-muted)]",
      inset && "pl-8",
      className
    )}
    {...props}
  />
))
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName

const DropdownMenuSeparator = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-[var(--hc-border)]", className)}
    {...props}
  />
))
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName

const DropdownMenuShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn("ml-auto text-xs tracking-widest opacity-60", className)}
    {...props}
  />
)
DropdownMenuShortcut.displayName = "DropdownMenuShortcut"

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
}
