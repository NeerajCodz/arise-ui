import { hasNativeSelectDisclosure } from '../_shared/native-select-display';
import * as React from "react";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { NativeSelectBase } from '../_base/native-select';

export interface NativeSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...props }, ref) => {
    const hasDisclosure = hasNativeSelectDisclosure(props);
    return (
      <div dir={props.dir} className="relative font-sans">
        <NativeSelectBase
          className={cn(
            "w-full rounded-[8px] border-none bg-[rgba(255,255,255,0.03)] ps-3 py-2 text-sm text-[var(--pd-text)] ring-offset-background placeholder:text-muted-foreground arise-forced-focus focus:outline-none focus:ring-1 focus:ring-[var(--pd-accent)] disabled:cursor-not-allowed disabled:opacity-50",
            hasDisclosure ? 'appearance-none h-10 pe-9' : 'pe-3 min-h-20',
            className
          )}
          ref={ref}
          {...props}
        >
          {children}
        </NativeSelectBase>
        {hasDisclosure && <ChevronDown aria-hidden="true" className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50 pointer-events-none" />}
      </div>
    )
  }
)
NativeSelect.displayName = "NativeSelect"

export { NativeSelect }
