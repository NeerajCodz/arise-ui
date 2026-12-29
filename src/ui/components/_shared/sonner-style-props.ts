import type { ComponentProps } from 'react';
import type { Toaster } from 'sonner';

/** Use the installed Sonner contract rather than recreating its option types. */
export type SonnerToastOptions = NonNullable<ComponentProps<typeof Toaster>['toastOptions']>;
type StyleProps = Pick<ComponentProps<typeof Toaster>, 'className' | 'toastOptions'>;

function defined<T extends object>(value: T | undefined): Partial<T> {
  return Object.fromEntries(Object.entries(value ?? {}).filter(([, property]) => property !== undefined)) as Partial<T>;
}

/** A caller can override individual options/parts without erasing other family defaults. */
export function mergeSonnerToastOptions(
  defaults: SonnerToastOptions = {},
  overrides?: SonnerToastOptions,
): SonnerToastOptions {
  const options = { ...defaults, ...defined(overrides) };
  if (defaults.classNames || overrides?.classNames) {
    options.classNames = { ...defaults.classNames, ...defined(overrides?.classNames) };
  }
  return options;
}

/** Keep the family container's group hooks; append additional caller classes. */
export function mergeSonnerStyleProps<P extends StyleProps>(family: StyleProps, caller: P): Omit<P, keyof StyleProps> & { className: string; toastOptions: SonnerToastOptions } {
  return {
    ...caller,
    className: [family.className, caller.className].filter(Boolean).join(' ').trim(),
    toastOptions: mergeSonnerToastOptions(family.toastOptions, caller.toastOptions),
  };
}
