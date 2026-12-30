import { cn } from '@/lib/utils';
import { Check, ChevronsUpDown } from 'lucide-react';
import * as React from 'react';
import { angularFrame, angularCorners, angularFocus } from '../_shared/angular-frame';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './command';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface ComboboxProps {
    options: { value: string; label: string }[];
    value?: string;
    onValueChange?: (value: string) => void;
    placeholder?: string;
    emptyText?: string;
    className?: string;
    visualType?: string; // Kept for compatibility, though mainly styles popover trigger
}

export function Combobox({ 
    options, 
    value, 
    onValueChange, 
    placeholder = 'Select option...', 
    emptyText = 'No option found.',
    className
}: ComboboxProps) {
    const [open, setOpen] = React.useState(false)
   
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            role='combobox'
            aria-expanded={open}
            className={cn(
                angularFrame({}, className),
                angularCorners,
                angularFocus({}),
                'flex h-10 w-full items-center justify-between bg-[var(--ac-surface)] px-3 py-2 text-sm placeholder:text-[var(--text-muted)] disabled:cursor-not-allowed disabled:opacity-50 font-mono text-[var(--text-primary)] transition-colors hover:bg-[var(--ac-accent)]/10 [--corner:6px] motion-reduce:transition-none',
                className
            )}
          >
            {value
              ? options.find((option) => option.value === value)?.label
              : placeholder}
            <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
          </button>
        </PopoverTrigger>
        <PopoverContent style={{ clipPath: 'none', border: 0, padding: 0, width: 200, background: 'transparent', boxShadow: 'none' }}>
              <Command aria-label={placeholder}>
                <CommandInput placeholder={placeholder} />
                <CommandList>
                  <CommandEmpty>{emptyText}</CommandEmpty>
                  <CommandGroup>
                    {options.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        onSelect={(currentValue) => {
                            onValueChange?.(currentValue === value ? '' : currentValue)
                            setOpen(false)
                        }}
                      >
                        <Check
                          className={cn(
                            'mr-2 h-4 w-4 text-[var(--ac-accent)]',
                            value === option.value ? 'opacity-100' : 'opacity-0'
                          )}
                        />
                        {option.label}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
        </PopoverContent>
      </Popover>
    )
}

// Also export parts if needed for custom composition, but adhering to the design
export const ComboboxTrigger = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
    ({ className, children, ...props }, ref) => (
        <button
            ref={ref}
            className={cn(
                angularFrame(props, className),
                angularCorners,
                angularFocus(props),
                'flex h-10 w-full items-center justify-between bg-[var(--ac-surface)] px-3 py-2 text-sm placeholder:text-[var(--text-muted)] disabled:cursor-not-allowed disabled:opacity-50 font-mono text-[var(--text-primary)] transition-colors hover:bg-[var(--ac-accent)]/10 [--corner:6px] motion-reduce:transition-none',
                className
            )}
            {...props}
        >
            {children}
            <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </button>
    )
);
ComboboxTrigger.displayName = 'ComboboxTrigger';
