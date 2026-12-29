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
        attached ? buttonGroupSeamClass(orientation) : 'gap-2',
        attached && 'rounded-2xl shadow-sm [&>*]:border-[var(--lg-border)]',
        attached && orientation === 'horizontal' && '[&>*:first-child]:rounded-s-2xl [&>*:last-child]:rounded-e-2xl',
        attached && orientation === 'vertical' && '[&>*:first-child]:rounded-t-2xl [&>*:last-child]:rounded-b-2xl',
        className
      )}
      {...props}
    />
  )
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
