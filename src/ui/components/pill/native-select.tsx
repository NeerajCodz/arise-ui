import * as React from 'react';
import { cn } from '@/lib/utils';
import { NativeSelectBase } from '../_base/native-select';

export interface NativeSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}


const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <NativeSelectBase
        className={cn(
          'flex h-10 w-full rounded-full items-center justify-between border border-[var(--ac-border)] bg-[var(--ac-surface)] px-3 py-2 text-sm placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-[var(--ac-accent)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-[var(--text-primary)]',
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </NativeSelectBase>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';

export { NativeSelect };
