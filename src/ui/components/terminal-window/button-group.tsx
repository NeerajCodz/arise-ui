import * as React from 'react';
import { cn } from '@/lib/utils';
import { ButtonGroupBase, type ButtonGroupBaseProps } from '../_base/button-group';
import { buttonGroupSeamClass } from '../_shared/button-group-layout';
import { terminalWindowEffectsClass, type TerminalWindowEffects } from './_effects';

export interface ButtonGroupProps extends ButtonGroupBaseProps {
  effects?: TerminalWindowEffects;
}

const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  ({ className, orientation = 'horizontal', attached = true, effects = 'on', ...props }, ref) => (
    <ButtonGroupBase
      ref={ref}
      orientation={orientation}
      attached={attached}
      className={cn(
        terminalWindowEffectsClass(effects),
        'inline-flex',
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        attached ? buttonGroupSeamClass(orientation) : 'gap-2',
        attached && 'rounded-none shadow-sm shadow-black/5 [&>*]:rounded-none',
        className
      )}
      {...props}
    />
  )
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
