import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import * as React from 'react';
import { ToggleGroupPrimitive } from '../_base/toggle-group';
import { type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { tacticalHudEffectsClass, type TacticalHudEffects, bracketsStyle } from './_effects';
import { toggleVariants } from './toggle';


const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & ToggleStructureInput
>({
  size: 'default',
  variant: 'default',
});

const ToggleGroup = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> & { effects?: TacticalHudEffects } &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, effects = 'on', visualType, variant, size, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn(tacticalHudEffectsClass(effects), 'flex data-[orientation=vertical]:flex-col items-center justify-center gap-1', className)}
    {...props}
  >
    <ToggleGroupContext.Provider value={{ variant, size, visualType }}>
      {children}
    </ToggleGroupContext.Provider>
  </ToggleGroupPrimitive.Root>
));

ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName;


const ToggleGroupItem = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> & { effects?: TacticalHudEffects } &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, effects = 'on', children, visualType, variant, size, style, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext);

  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={cn(tacticalHudEffectsClass(effects), 
        toggleVariants({
          variant: resolveToggleStructure(context.visualType ?? visualType, context.variant || variant),
          size: context.size || size,
        }),
        className
      )}
      style={{ ...bracketsStyle, '--corner': '6px', ...style } as React.CSSProperties}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
});

ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName;

export { ToggleGroup, ToggleGroupItem };
