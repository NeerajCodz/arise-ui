import { cn } from "@/lib/utils";
import * as React from "react";
import { ButtonGroupBase, type ButtonGroupBaseProps } from '../_base/button-group';
import { buttonGroupSeamClass } from '../_shared/button-group-layout';
import { ghostEffectsClass, type GhostEffects } from "./_effects";

const ButtonGroup = React.forwardRef<
  HTMLDivElement,
  ButtonGroupBaseProps & { effects?: GhostEffects }
>(({ className, effects = "on", orientation = 'horizontal', attached = true, ...props }, ref) => (
  <ButtonGroupBase
    ref={ref}
    orientation={orientation}
    attached={attached}
    className={cn(
      ghostEffectsClass(effects),
      "flex",
      orientation === 'vertical' ? 'flex-col' : 'flex-row',
      attached ? buttonGroupSeamClass(orientation) : 'gap-2',
      className
    )}
    {...props}
  />
));
ButtonGroup.displayName = "ButtonGroup";

export { ButtonGroup };
