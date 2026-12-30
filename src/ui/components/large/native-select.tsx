import { hasNativeSelectDisclosure } from '../_shared/native-select-display';
import * as React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import { NativeSelectBase } from '../_base/native-select';

export interface NativeSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...props }, ref) => {
    const hasDisclosure = hasNativeSelectDisclosure(props);
    return (
      <div dir={props.dir} className="relative">
        <NativeSelectBase
          className={cn(
            'w-full rounded-2xl border border-[var(--lg-border)] bg-[var(--lg-surface)] ps-4 py-2 text-base ring-offset-background placeholder:text-muted-foreground arise-forced-focus focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
            hasDisclosure ? 'appearance-none h-14 pe-11' : 'pe-4 min-h-20',
            className
          )}
          ref={ref}
          {...props}
        >
          {children}
        </NativeSelectBase>
        {hasDisclosure && <ChevronDown aria-hidden="true" className="absolute end-4 top-1/2 h-5 w-5 -translate-y-1/2 opacity-50 pointer-events-none" />}
      </div>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';

export { NativeSelect };
