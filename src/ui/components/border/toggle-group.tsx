import { buttonGroupSeamClass } from '../_shared/button-group-layout';
import { resolveToggleStructure } from '../_shared/toggle-structure';
import { cn } from '@/lib/utils';
import { ToggleGroupBase, ToggleGroupItemBase, type ToggleGroupBaseProps, type ToggleGroupItemBaseProps } from '@/ui/components/_base/toggle-group';
import { VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { toggleVariants } from './toggle';

const ToggleGroupVisualContext = React.createContext<string | undefined>(undefined);

const ToggleGroup = React.forwardRef<React.ComponentRef<typeof ToggleGroupBase>, ToggleGroupBaseProps>(
  ({ className, visualType, appearance = 'joined', children, ...props }, ref) => (
    <ToggleGroupBase
      ref={ref}
      visualType={visualType}
      appearance={appearance}
      className={cn(
        'flex data-[orientation=vertical]:flex-col items-center justify-center',
        appearance === 'separated' ? 'gap-2' : buttonGroupSeamClass(props.orientation === 'vertical' ? 'vertical' : 'horizontal'),
        className
      )}
      {...props}
    >
      <ToggleGroupVisualContext.Provider value={visualType}>{children}</ToggleGroupVisualContext.Provider>
    </ToggleGroupBase>
  )
);
ToggleGroup.displayName = 'ToggleGroup';

export interface ToggleGroupItemProps extends ToggleGroupItemBaseProps, VariantProps<typeof toggleVariants> {}

const ToggleGroupItem = React.forwardRef<React.ComponentRef<typeof ToggleGroupItemBase>, ToggleGroupItemProps>(
  ({ className, visualType, size, ...props }, ref) => {
    const context = React.useContext(ToggleGroupVisualContext);
    return (
    <ToggleGroupItemBase
      ref={ref}
      className={cn(toggleVariants({ visualType: resolveToggleStructure(context ?? visualType), size, className }))}
      {...props}
    />
    );
  }
);
ToggleGroupItem.displayName = 'ToggleGroupItem';

export { ToggleGroup,ToggleGroupItem };
