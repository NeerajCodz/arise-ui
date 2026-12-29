import { buttonGroupSeamClass } from '../_shared/button-group-layout';
import * as React from 'react';
import { ButtonGroupBase, type ButtonGroupBaseProps } from '../_base/button-group';
import { cn } from '@/lib/utils';

export interface ButtonGroupProps extends ButtonGroupBaseProps {}

const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  ({ className, orientation = 'horizontal', attached = true, ...props }, ref) => {
    return (
      <ButtonGroupBase
        ref={ref}
        orientation={orientation}
        attached={attached}
        className={cn(
          'flex',
          orientation === 'vertical' ? 'flex-col' : 'flex-row',
          attached ? buttonGroupSeamClass(orientation, 2) : 'gap-2',
          className
        )}
        {...props}
      />
    );
  }
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
