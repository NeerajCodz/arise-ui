import { cn } from '@/lib/utils';
import * as React from 'react';
import type { BaseUIProps } from '../../types/common';
import { PopoverArrowBase, PopoverBase, PopoverCloseBase, PopoverContentBase, PopoverTriggerBase } from '../_base/popover';

export const Popover = PopoverBase;
export const PopoverTrigger = PopoverTriggerBase;
export const PopoverClose = PopoverCloseBase;

type DefaultPopoverContentProps = React.ComponentPropsWithoutRef<typeof PopoverContentBase> &
  Pick<BaseUIProps, 'effects' | 'animated' | 'uiType'> & { visualType?: string };

export const PopoverContent = React.forwardRef<React.ComponentRef<typeof PopoverContentBase>, DefaultPopoverContentProps>(
  ({ className, style, align = 'center', sideOffset = 4, effects, animated, uiType, visualType, ...props }, ref) => {
    // Only the stock native host owns this decorative layer. Keep the
    // caller's Slot, raw HTML, retained Content and explicit motion intact.
    const callerMotion = Object.keys(style ?? {}).some(name => /^(animation|transition)/.test(name)) ||
      className?.split(/\s+/).some(token =>
        token.includes('after:') || token.includes('::after') ||
        /(?:^|:)\[&(?:\[[^\]]*\]|[^"'[\]])*:after(?![\w-])[^\]]*\]:/i.test(token)
      );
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
