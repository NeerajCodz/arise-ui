import * as React from 'react';
import { cn } from '@/lib/utils';
import { SkeletonBase } from '../_base/skeleton';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <SkeletonBase
      className={cn(
        'rounded-full data-[type=pulse]:animate-pulse motion-reduce:animate-none bg-[var(--ac-border)]/20',
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
