import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import * as React from 'react';
import { ToggleGroupPrimitive } from '../_base/toggle-group';
import { type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';
import { toggleVariants } from './toggle';
import { getNeonGlow } from './_effects';

const ToggleGroupContext = React.createContext<VariantProps<typeof toggleVariants> & ToggleStructureInput>({});

const ToggleGroup = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, visualType, variant, size, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn('flex data-[orientation=vertical]:flex-col items-center justify-center gap-2', className)}
    {...props}
  >
    <ToggleGroupContext.Provider value={{ variant, size, visualType }}>
      {children}
    </ToggleGroupContext.Provider>
  </ToggleGroupPrimitive.Root>
));

ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName;

const ToggleGroupItem = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> &
    VariantProps<typeof toggleVariants> & ToggleStructureInput & { effects?: boolean }
>(({ className, children, visualType, variant, size, effects = true, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext);
  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={cn(
        toggleVariants({
          variant: resolveToggleStructure(context.visualType ?? visualType, context.variant || variant),
          size: context.size || size,
        }),
        effects && resolveToggleStructure(context.visualType ?? visualType, context.variant || variant) === 'outline' && getNeonGlow(true),
        effects && "data-[state=on]:shadow-[0_0_15px_var(--ne-primary)]",
        className
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
});

ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName;

export { ToggleGroup, ToggleGroupItem };
