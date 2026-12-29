import { buttonGroupSeamClass } from '../_shared/button-group-layout';
import { cn } from '@/lib/utils';
import { ButtonGroupBase } from '@/ui/components/_base/button-group';
import * as React from 'react';

const ButtonGroup = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof ButtonGroupBase>>(
  ({ className, orientation = 'horizontal', attached = true, ...props }, ref) => (
    <ButtonGroupBase
      ref={ref}
      orientation={orientation}
      attached={attached}
      className={cn(
        'flex',
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        attached ? buttonGroupSeamClass(orientation) : 'gap-2',
        className
      )}
      {...props}
    />
  )
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
