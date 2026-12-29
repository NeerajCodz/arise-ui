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
            'w-full border border-[var(--mg-border)] bg-[var(--mg-surface)] ps-3 py-2 text-sm font-mono shadow-sm ring-offset-background placeholder:text-muted-foreground arise-forced-focus focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-[var(--mg-text)] hover:border-[var(--mg-accent)] transition-colors',
            hasDisclosure ? 'appearance-none h-10 pe-9' : 'pe-3 min-h-20',
            className
          )}
          ref={ref}
          {...props}
        >
          {children}
        </NativeSelectBase>
        {hasDisclosure && <ChevronDown aria-hidden="true" className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50 pointer-events-none text-[var(--mg-text)]" />}
      </div>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';

export { NativeSelect };
