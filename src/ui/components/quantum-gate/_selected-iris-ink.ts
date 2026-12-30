import { isValidElement, type ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

const selectedInkUtilities = new Set([
  'data-[state=checked]:text-(--qg-iris-1-foreground)',
  'data-[state=active]:text-[var(--qg-iris-1-foreground)]',
  'data-[state=on]:text-[var(--qg-iris-1-foreground)]',
]);

// Quantum's cn preserves caller class order without merging. A matching
// caller-selected text utility must intentionally replace the accessible
// default iris ink, even if it formerly lost by generated CSS order. The
// caller then owns its chosen contrast. Infer conflicts only for these three
// ink literals; preserve every other utility and caller class verbatim.
export function preserveSelectedIrisCallerInk(base: string, caller?: string, slottedChild?: ReactNode): string {
  // Radix appends the asChild host's classes after the trigger's classes.
  // Inspect only that actual slotted prop; ordinary nested content is not
  // the selected host and cannot replace its ink.
  const childClass = isValidElement<{ className?: unknown }>(slottedChild)
    && typeof slottedChild.props.className === 'string' ? slottedChild.props.className : undefined;
  if (!caller && !childClass) return base;
  return base.replace(/\S+/g, utility => selectedInkUtilities.has(utility)
    && !twMerge(utility, caller, childClass).split(/\s+/).includes(utility) ? '' : utility);
}
