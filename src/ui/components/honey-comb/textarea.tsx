import { nativeFieldFallbackClass } from '../_shared/native-field-frame';
import * as React from "react";
import { TextareaBase } from '../_base/textarea';

import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, style, ...props }, ref) => {
    return (
      <TextareaBase
        className={cn(
          "arise-angular-field arise-angular-field--bevel arise-angular-field--honey flex min-h-[80px] w-full bg-[var(--hc-surface)] px-3 py-2 text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 text-[var(--hc-text-primary)] font-body [--corner:5px]",
          nativeFieldFallbackClass(style),
          className
        )}
        style={style}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
