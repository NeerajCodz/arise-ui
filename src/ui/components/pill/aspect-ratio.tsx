import * as React from 'react';
import { AspectRatioBase, type AspectRatioBaseProps } from '../_base/aspect-ratio';
import { cn } from '@/lib/utils';

export interface AspectRatioProps extends AspectRatioBaseProps {}

export const AspectRatio = React.forwardRef<React.ComponentRef<typeof AspectRatioBase>, AspectRatioProps>(
  ({ className, style, ...props }, ref) => (
    <AspectRatioBase
      ref={ref}
      style={style}
      className={cn('rounded-[2rem] overflow-hidden bg-[var(--ac-surface)] border border-[var(--ac-border)]', className)}
      {...props}
    />
  )
);
AspectRatio.displayName = 'AspectRatio';
