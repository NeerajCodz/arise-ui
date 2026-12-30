import { isValidElement, type ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

const selectedInkUtilities = new Set([
  'data-[state=active]:text-[var(--ne-choice-selected-foreground)]',
  'data-[state=checked]:text-[var(--ne-choice-selected-foreground)]',
]);

// Only exactly matching caller-selected text utilities replace these semantic
// defaults. Keep the ordinary state cascade, unrelated utilities and caller
// classes intact. A real Tabs.Trigger Slot child's class is caller-owned.
export function preserveNeonChoiceCallerInk(base: string, caller?: string, slottedChild?: ReactNode): string {
  const childClass = isValidElement<{ className?: unknown }>(slottedChild)
    && typeof slottedChild.props.className === 'string' ? slottedChild.props.className : undefined;
  if (!caller && !childClass) return base;
  return base.replace(/\S+/g, utility => selectedInkUtilities.has(utility)
    && !twMerge(utility, caller, childClass).split(/\s+/).includes(utility) ? '' : utility);
}
