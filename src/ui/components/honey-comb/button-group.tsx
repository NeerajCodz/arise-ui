import * as React from "react";
import { cn } from "@/lib/utils";
import { ButtonGroupBase, type ButtonGroupBaseProps } from '../_base/button-group';

const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupBaseProps>(
  ({ className, orientation = 'horizontal', attached = true, ...props }, ref) => (
    <ButtonGroupBase
      ref={ref}
      orientation={orientation}
      attached={attached}
      className={cn(
        "inline-flex",
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        // Keep the actual honeycomb cuts intact instead of overlapping contours.
        attached ? 'gap-px' : 'gap-2',
        className
      )}
      {...props}
    />
  )
);
ButtonGroup.displayName = "ButtonGroup";

export { ButtonGroup };
