import { cn } from '@/lib/utils';
import * as React from 'react';
import type { BaseUIProps } from '../../types/common';
import { PopoverArrowBase, PopoverBase, PopoverCloseBase, PopoverContentBase, PopoverTriggerBase } from '../_base/popover';

export const Popover = PopoverBase;
export const PopoverTrigger = PopoverTriggerBase;
export const PopoverClose = PopoverCloseBase;

type DefaultPopoverContentProps = React.ComponentPropsWithoutRef<typeof PopoverContentBase> &
  Pick<BaseUIProps, 'effects' | 'animated' | 'uiType'> & { visualType?: string };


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
function popoverAfterVariant(variant: string) {
  if(variant==='after')return {after:true, retargets:false};
  if(variant==='*'||variant==='**')return {after:false, retargets:true};
  if(variant[0]!=='['||variant.at(-1)!==']')return {after:false,retargets:false};
  const selector=variant.slice(1,-1);
  if(selector.startsWith('@'))return {after:false,retargets:false};
  let host=false, branchHost=false, pseudo=false, after=false, allRetargeted=true;
  const relativeStart=/^[>+~]/.test(selector);
  let relative=relativeStart;
  const finish=()=>{
    after ||= host&&pseudo;
    allRetargeted &&= relative || (branchHost&&!host);
    host=branchHost=pseudo=relative=false;
  };
  eachSelectorTopLevel(selector,(c,i)=>{
    if(c===',')finish();
    else if(/[_\s>+~]/.test(c)||(c==='|'&&(selector[i-1]==='|'||selector[i+1]==='|'))){host=pseudo=false;}
    else if(c==='&'||(c===':'&&/^:(?:is|where)\(&\)/i.test(selector.slice(i)))){host=branchHost=true;}
    else if(host&&c===':'&&/^::?after(?![\w\\-])/i.test(selector.slice(i)))pseudo=true;
  });
  finish();
  return {after,retargets:allRetargeted};
}
function hasCallerHostAfter(token: string) {
  const variants: string[] = [];
  let left=0;
  eachSelectorTopLevel(token,(c,i)=>{
    if(c===':'){variants.push(token.slice(left,i));left=i+1;}
  });
  const ownership=variants.map(popoverAfterVariant);
  return ownership.some(row=>row.after)&&!ownership.some(row=>row.retargets);
}

export const PopoverContent = React.forwardRef<React.ComponentRef<typeof PopoverContentBase>, DefaultPopoverContentProps>(
  ({ className, style, align = 'center', sideOffset = 4, effects, animated, uiType, visualType, ...props }, ref) => {
    // Only the stock native host owns this decorative layer. Keep the
    // caller's Slot, raw HTML, retained Content and explicit motion intact.
    const callerMotion = Object.keys(style ?? {}).some(name => /^(animation|transition)/.test(name)) ||
      className?.split(/\s+/).some(hasCallerHostAfter);
    const ownsEntry = !props.asChild && !props.forceMount && !props.dangerouslySetInnerHTML &&
      props.type !== 'unstyled' && uiType !== 'unstyled' && visualType !== 'unstyled' && !callerMotion;
    return (
      <PopoverContentBase
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        style={style}
        className={cn(
          'z-50 w-72 rounded-md border border-[var(--df-border)] bg-[var(--df-surface)] p-4 text-[var(--df-text)] shadow-md outline-none',
          className
        )}
        {...props}
        {...(ownsEntry ? { 'data-arise-default-popover-entry': effects !== 'off' && animated !== false ? 'on' : 'off' } : {})}
      />
    );
  }
);
PopoverContent.displayName = 'PopoverContent';

export const PopoverArrow = React.forwardRef<React.ComponentRef<typeof PopoverArrowBase>, React.ComponentPropsWithoutRef<typeof PopoverArrowBase>>(
  ({ className, ...props }, ref) => (
    <PopoverArrowBase
      ref={ref}
      className={cn('fill-[var(--df-border)]', className)}
      {...props}
    />
  )
);
PopoverArrow.displayName = 'PopoverArrow';
