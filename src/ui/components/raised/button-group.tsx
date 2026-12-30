import * as React from 'react';
import { cn } from '@/lib/utils';
import { ButtonGroupBase, type ButtonGroupBaseProps } from '../_base/button-group';

const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupBaseProps>(
  ({ className, orientation = 'horizontal', attached = true, ...props }, ref) => (
    <ButtonGroupBase
      ref={ref}
      orientation={orientation}
      attached={attached}
      className={cn(
        'inline-flex',
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        attached
          ? 'gap-0 rounded-[4px] shadow-[4px_4px_0_var(--ra-shadow)] border-2 border-[var(--ra-border)] bg-[var(--ra-surface)] [&>*]:rounded-none [&>*]:border-0 [&>*]:shadow-none [&>*:hover]:shadow-none [&>*:focus]:shadow-none [&>*:focus-visible]:z-10 [&>*:active]:translate-x-0 [&>*:active]:translate-y-0 [&>*:active]:bg-[var(--ra-accent)]/20'
          : 'gap-2',
        attached && orientation === 'horizontal' && '[&>*:not(:last-child)]:border-e-2 [&>*:not(:last-child)]:border-[var(--ra-border)]',
        attached && orientation === 'vertical' && '[&>*:not(:last-child)]:border-b-2 [&>*:not(:last-child)]:border-[var(--ra-border)]',
        className
      )}
      {...props}
    />
  )
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
