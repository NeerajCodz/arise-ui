import { cn } from '@/lib/utils';
import * as React from 'react';
import { RadioGroupPrimitive } from '../_base/radio-group';
import { angularCorners, angularFocus, angularFrame } from '../_shared/angular-frame';

const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn('grid gap-2', className)}
      {...props}
      ref={ref}
    />
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const INDICATOR_CLIP_PATH = 'polygon(var(--corner) 0%, calc(100% - var(--corner)) 0%, 100% var(--corner), 100% calc(100% - var(--corner)), calc(100% - var(--corner)) 100%, var(--corner) 100%, 0% calc(100% - var(--corner)), 0% var(--corner))';

const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        angularFrame(props, className, 1, 'accent'),
        angularCorners,
        angularFocus(props),
        'aspect-square h-4 w-4 text-[var(--ac-accent)] disabled:cursor-not-allowed disabled:opacity-50 [--corner:3px]',
        className
      )}
      {...props}
    >
      {props.asChild ? props.children : <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <div className="h-2.5 w-2.5 bg-current forced-colors:bg-[Highlight] forced-colors:[forced-color-adjust:none]" style={{ clipPath: INDICATOR_CLIP_PATH, '--corner': '2px' } as React.CSSProperties} />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup,RadioGroupItem };
