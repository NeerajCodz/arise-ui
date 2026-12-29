import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import * as React from 'react';
import { ToggleGroupPrimitive } from '../_base/toggle-group';
import { VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { toggleVariants } from '@/ui/components/terminal-window/toggle';
import { terminalWindowEffectsClass, type TerminalWindowEffects } from './_effects';

const ToggleGroup = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> &
    VariantProps<typeof toggleVariants> & ToggleStructureInput & { effects?: TerminalWindowEffects }
>(({ className, visualType, variant, size, children, effects = 'on', ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn(terminalWindowEffectsClass(effects), 'flex data-[orientation=vertical]:flex-col items-center justify-center gap-1', className)}
    {...props}
  >
    <ToggleGroupContext.Provider value={{ variant, size, visualType }}>
      {children}
    </ToggleGroupContext.Provider>
  </ToggleGroupPrimitive.Root>
));
ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName;

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & ToggleStructureInput
>({
  size: 'default',
  variant: 'default',
});

const ToggleGroupItem = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> &
    VariantProps<typeof toggleVariants> & ToggleStructureInput & { effects?: TerminalWindowEffects }
>(({ className, children, visualType, variant, size, effects = 'on', ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext);

  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={cn(terminalWindowEffectsClass(effects), 
        toggleVariants({
          variant: resolveToggleStructure(context.visualType ?? visualType, context.variant || variant),
          size: context.size || size,
        }),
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
