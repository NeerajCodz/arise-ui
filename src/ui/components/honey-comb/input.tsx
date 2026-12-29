import { nativeFieldFallbackClass } from '../_shared/native-field-frame';

import * as React from "react";

import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, style, ...props }, ref) => {
    return (
      <div className="relative group">
        <input
          type={type}
          className={cn(
            "arise-angular-field arise-angular-field--bevel arise-angular-field--honey flex h-10 w-full bg-[var(--hc-surface)] px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 text-[var(--hc-text-primary)] font-body [--corner:5px]",
            nativeFieldFallbackClass(style),
            className
          )}
          style={style}
          ref={ref}
          {...props}
        />
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
