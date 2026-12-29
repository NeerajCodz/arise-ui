import { cn } from '@/lib/utils';
import * as React from 'react';
import { AspectRatioBase, type AspectRatioBaseProps } from '../_base/aspect-ratio';

export interface AspectRatioProps extends AspectRatioBaseProps {}

export const AspectRatio = React.forwardRef<React.ComponentRef<typeof AspectRatioBase>, AspectRatioProps>(
  ({ className, style, ...props }, ref) => (
    <AspectRatioBase
      ref={ref}
      style={style}
      className={cn('[--corner:12px] overflow-hidden bg-[var(--ac-surface)] cyber-shape-frame-after [--cyber-cut-tl:var(--corner)] [--cyber-cut-tr:var(--corner)] [--cyber-cut-br:var(--corner)] [--cyber-cut-bl:var(--corner)] [--cyber-border-width:1px] [--cyber-border-color:var(--ac-border)]', className)}
      {...props}
    />
  )
);
AspectRatio.displayName = 'AspectRatio';
