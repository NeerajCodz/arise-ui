import { hasNativeSelectDisclosure } from '../_shared/native-select-display';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import * as React from 'react';
import { NativeSelectBase, NativeSelectOptGroupBase, NativeSelectOptionBase, type NativeSelectBaseProps } from '../_base/native-select';

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectBaseProps>(
  ({ className, selectSize = 'md', visualType = 'default', children, ...props }, ref) => {
    const hasDisclosure = hasNativeSelectDisclosure(props);
    return (
      <div dir={props.dir} className='relative'>
          <NativeSelectBase
          ref={ref}
          selectSize={selectSize}
          visualType={visualType}
          className={cn(
              'w-full rounded-md border border-[var(--df-border)] bg-[var(--df-surface)] ps-3 py-2 text-sm placeholder:text-[var(--df-muted)] arise-forced-focus focus:outline-none focus:ring-2 focus:ring-[var(--df-accent)] disabled:cursor-not-allowed disabled:opacity-50',
              selectSize === 'sm' && 'ps-2 py-1',
              selectSize === 'md' && 'ps-3 py-2',
              selectSize === 'lg' && 'ps-4 py-3',
              hasDisclosure && 'appearance-none pe-9',
              hasDisclosure ? (selectSize === 'sm' ? 'h-8' : selectSize === 'lg' ? 'h-12' : 'h-10') : 'pe-3 min-h-20',
              className
          )}
          {...props}
          >
          {children}
          </NativeSelectBase>
          {hasDisclosure && <ChevronDown aria-hidden="true" className='absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none opacity-50' />}
      </div>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';

export const NativeSelectOption = NativeSelectOptionBase;
export const NativeSelectOptGroup = NativeSelectOptGroupBase;
