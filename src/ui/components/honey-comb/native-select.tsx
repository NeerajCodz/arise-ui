import { nativeFieldFallbackClass } from '../_shared/native-field-frame';
import * as React from "react";
import { NativeSelectBase } from '../_base/native-select';

import { cn } from "@/lib/utils";

export interface NativeSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <NativeSelectBase
        className={cn(
          "arise-angular-field arise-angular-field--bevel arise-angular-field--honey flex h-10 w-full items-center justify-between bg-[var(--hc-surface)] px-3 py-2 text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 [--corner:10px]",
          nativeFieldFallbackClass(props.style),
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </NativeSelectBase>
    )
  }
)
NativeSelect.displayName = "NativeSelect"

export { NativeSelect }
