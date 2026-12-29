import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '@/ui/components/_base/spinner';

const Spinner = ({ className, ...props }: SpinnerBaseProps) => {
  return (
    <SpinnerBase
      className={cn('inline-block animate-spin motion-reduce:animate-none border-2 border-current/30 border-t-current h-6 w-6 data-[size=xs]:h-3 data-[size=xs]:w-3 data-[size=sm]:h-4 data-[size=sm]:w-4 data-[size=lg]:h-9 data-[size=lg]:w-9 data-[size=xl]:h-12 data-[size=xl]:w-12 rounded-none text-[var(--cb-trace-lit)] drop-shadow-[0_0_5px_currentColor]', className)}
      {...props}
    />
  );
};

export { Spinner };
