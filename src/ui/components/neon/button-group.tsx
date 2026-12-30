import * as React from 'react';
import { cn } from '@/lib/utils';
import { ButtonGroupBase, type ButtonGroupBaseProps } from '../_base/button-group';
import { buttonGroupSeamClass } from '../_shared/button-group-layout';

const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupBaseProps>(
  ({ className, orientation = 'horizontal', attached = true, ...props }, ref) => (
    <ButtonGroupBase
      ref={ref}
      orientation={orientation}
      attached={attached}
      className={cn(
        'inline-flex',
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        attached ? buttonGroupSeamClass(orientation, 2) : 'gap-2',
        className
      )}
      {...props}
    />
  )
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
