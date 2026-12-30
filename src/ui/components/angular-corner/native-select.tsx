import { nativeFieldFallbackClass } from '../_shared/native-field-frame';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { NativeSelectBase } from '../_base/native-select';

export interface NativeSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...props }, ref) => (
    <NativeSelectBase
      className={cn(
        'arise-angular-field h-10 w-full bg-[var(--ac-surface)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50 [--corner:6px]',
        nativeFieldFallbackClass(props.style),
        className
      )}
      ref={ref}
      {...props}
    >
      {children}
    </NativeSelectBase>
  )
);
NativeSelect.displayName = 'NativeSelect';

export { NativeSelect };
