import * as React from 'react';
import { CheckboxPrimitive } from '../_base/checkbox';
import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';
import { preserveNeonChoiceCallerInk } from './_choice-ink';
import { getNeonGlow, type NeonEffects } from './_effects';

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & { effects?: NeonEffects }
>(({ className, effects = true, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      preserveNeonChoiceCallerInk('peer h-4 w-4 shrink-0 border border-[var(--ne-primary)] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--ne-primary)] data-[state=checked]:text-[var(--ne-choice-selected-foreground)] rounded-none', className),
      getNeonGlow(effects),
      className
    )}
    {...props}
  >
    {props.asChild ? props.children : <CheckboxPrimitive.Indicator
      className={cn('flex items-center justify-center text-current')}
    >
      <Check className="h-4 w-4" />
    </CheckboxPrimitive.Indicator>}
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
