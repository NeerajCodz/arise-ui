'use client';

import React from 'react';
import { createHandler } from '../core/create-handler';
import type { BaseUIProps } from '../types/common';
import type { SpinnerProps as SpinnerTypeProps } from '../types/components/feedback';

export type SpinnerProps = Omit<SpinnerTypeProps, 'version'> & BaseUIProps &
  Pick<React.HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label' | 'aria-labelledby' | 'aria-live'>;

const SpinnerHandler = createHandler<SpinnerProps>({
  componentName: 'spinner',
  exportName: 'Spinner'
});

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ version, variant, effects, label, animated = true, ...props }, ref) => {
    return (
      <SpinnerHandler
        ref={ref}
        version={version}
        variant={variant}
        effects={effects}
        label={label}
        role="status"
        aria-live="polite"
        aria-label={props['aria-labelledby'] ? undefined : label ?? 'Loading...'}
        {...props}
        data-arise-spinner-motion={animated ? 'spin' : 'static'}
      />
    );
  }
);

Spinner.displayName = 'Spinner';

export default Spinner;
