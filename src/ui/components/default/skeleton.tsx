import { cn } from '@/lib/utils';
import * as React from 'react';
import { SkeletonBase, SkeletonTextBase, type SkeletonBaseProps, type SkeletonTextBaseProps } from '../_base/skeleton';

export interface SkeletonProps extends SkeletonBaseProps {
  effects?: string;
}
export interface SkeletonTextProps extends SkeletonTextBaseProps {}

const getTypeStyles = (type: string, motion: boolean) => {
  switch (type) {
    case 'wave': return 'bg-[var(--df-border)]/30';
    case 'none':
    case 'unstyled': return 'bg-[var(--df-border)]/50';
    default: return cn('bg-[var(--df-border)]/50', motion && 'arise-skeleton__default-pulse');
  }
};

export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, type = 'pulse', shape = 'rectangle', animated, effects, ...props }, ref) => {
    const motion = animated !== false && effects !== 'off';
    return (
      <SkeletonBase
        ref={ref}
        type={type}
        shape={shape}
        animated={motion}
        className={cn(
          'rounded-md',
          shape === 'circle' && 'rounded-full',
          getTypeStyles(type, motion),
          className
        )}
        {...props}
      />
    );
  }
);
Skeleton.displayName = 'Skeleton';

export const SkeletonText = React.forwardRef<HTMLDivElement, SkeletonTextProps>(
    ({ className, ...props }, ref) => (
        <SkeletonTextBase ref={ref} className={className} {...props} />
    )
);
SkeletonText.displayName = 'SkeletonText';
