import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import * as React from 'react';
import { ToggleGroupPrimitive } from '../_base/toggle-group';
import { type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { techPanelEffectsClass, type TechPanelEffects } from './_effects';
import { techPanelToggleSkin, toggleVariants } from './toggle';


const ToggleGroup = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> & { effects?: TechPanelEffects } &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, effects = 'on', visualType, variant, size, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn(
      techPanelEffectsClass(effects),
      'flex data-[orientation=vertical]:flex-col items-center justify-center gap-0 [&>*:focus-visible]:z-10',
      props.orientation === 'vertical' ? '[&>*:not(:last-child)]:border-b-0' : '[&>*:not(:last-child)]:border-e-0',
      className
    )}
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
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> & { effects?: TechPanelEffects } &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, effects = 'on', children, visualType, variant, size, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext);

  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={cn(techPanelEffectsClass(effects), 
        techPanelToggleSkin({
          variant: resolveToggleStructure(context.visualType ?? visualType, context.variant || variant),
          visualType: context.visualType ?? visualType,
          semanticVariant: context.variant || variant,
          size: context.size || size,
          callerOwnsHost: props.asChild || props.dangerouslySetInnerHTML != null,
        }),
        className
      )}
      style={{ } as React.CSSProperties}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
});

ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName;

export { ToggleGroup, ToggleGroupItem };
