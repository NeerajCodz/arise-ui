'use client';

import type { ComponentPropsWithRef } from 'react';
import {
  FileInput as VendorRoot,
  FileInputTrigger as VendorTrigger,
  FileInputList as VendorList,
  FileInputItem as VendorItem,
  FileInputItemRemove as VendorRemove,
} from '@ui-sdk/react/file-input';

const fixed = [
  'asChild', 'render', 'class', 'role', 'tabIndex', 'contentEditable', 'dangerouslySetInnerHTML',
  'data-slot', 'data-disabled', 'data-required', 'data-dragging',
] as const;
const button = [
  'controller', 'type', 'disabled', 'aria-disabled', 'name', 'form', 'value', 'defaultValue',
  'formAction', 'formEncType', 'formMethod', 'formNoValidate', 'formTarget',
] as const;
const owned = {
  root: ['value', 'defaultValue', 'multiple', 'maxFiles', 'validate', 'directory', 'webkitdirectory',
    'capture', 'controller', 'announcement', 'debug', 'onDrop', 'onPaste'],
  trigger: button,
  list: [],
  item: ['file', 'value'],
  remove: [...button, 'file'],
} as const;

type Part = keyof typeof owned;
type Fixed<P extends Part> = typeof fixed[number] | typeof owned[P][number];
type FixedHost<Tag extends 'div' | 'button', P extends Part> =
  Omit<ComponentPropsWithRef<Tag>, Fixed<P>> & { [K in Fixed<P>]?: never };

type VendorProps = ComponentPropsWithRef<typeof VendorRoot>;
type Options = Pick<VendorProps, 'name' | 'form' | 'required' | 'disabled' | 'accept' | 'minSize' | 'maxSize'>;
type Change = NonNullable<VendorProps['onValueChange']>;
type Reject = NonNullable<VendorProps['onReject']>;
type ManualDetails = Parameters<Change>[1] & { reason: 'picker' | 'remove-press' };

export type FileInputProps = Omit<FixedHost<'div', 'root'>, keyof Options> & Options & {
  /** A cancelable local picker/remove proposal. Native form reset is not a proposal. */
  onValueChange?: (files: File[], details: ManualDetails) => void;
  /** Reports a rejected local selection after the native file control is restored. */
  onReject?: Reject;
};
export type FileInputTriggerProps = FixedHost<'button', 'trigger'>;
export type FileInputListProps = FixedHost<'div', 'list'>;
export type FileInputItemProps = FixedHost<'div', 'item'>;
export type FileInputItemRemoveProps = FixedHost<'button', 'remove'>;

const canonical = new Set([
  'id', 'style', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-description',
]);
const excluded = Object.fromEntries(Object.entries(owned).map(([part, names]) => [
  part, new Set([...fixed, ...names].map(name => name.toLowerCase())),
])) as Record<Part, Set<string>>;
for (const name of ['name', 'form', 'required', 'disabled', 'accept', 'minsize', 'maxsize']) {
  excluded.root.add(name);
}

function safeHost<T extends object>(props: T, part: Part) {
  // In parsed HTML the first case-insensitive attribute wins. Keep the caller's
  // canonical labels/styles and ordinary attributes, never a second host role or form.
  for (const key of Object.keys(props)) {
    const name = key.toLowerCase();
    if (excluded[part].has(name) || (key !== name && canonical.has(name))) delete props[key as keyof T];
  }
  return props;
}

function skin(base: string, className?: string) {
  return className ? base + ' ' + className : base;
}

function FileInputRoot({
  name, form, required, disabled, accept, minSize, maxSize, onValueChange, onReject,
  children, className, ...props
}: FileInputProps) {
  if ([minSize, maxSize].some(size => size !== undefined && (!Number.isSafeInteger(size) || size < 0)) ||
    (minSize !== undefined && maxSize !== undefined && minSize > maxSize)) {
    throw new RangeError('FileInput requires ordered non-negative integer byte limits');
  }
  return <VendorRoot {...safeHost(props, 'root')} name={name} form={form} required={required}
    disabled={disabled} accept={accept} minSize={minSize} maxSize={maxSize}
    onValueChange={onValueChange && ((files, details) => {
      if (details.reason === 'picker' || details.reason === 'remove-press') {
        onValueChange(files, details as ManualDetails);
      }
    })}
    onReject={onReject && ((files, details) => {
      // The vendor reports rejection immediately before repairing the native
      // picker FileList. Observe the settled native form, not the rejected selection.
      queueMicrotask(() => onReject(files, details));
    })}
    className={skin('arise-file-input', className)}>{children}</VendorRoot>;
}

export function FileInputTrigger({ className, ...props }: FileInputTriggerProps) {
  return <VendorTrigger {...safeHost(props, 'trigger')} className={skin('arise-file-input__trigger', className)} />;
}

export function FileInputList({ className, ...props }: FileInputListProps) {
  return <VendorList {...safeHost(props, 'list')} className={skin('arise-file-input__list', className)} />;
}

export function FileInputItem({ children, className, ...props }: FileInputItemProps) {
  return <VendorItem {...safeHost(props, 'item')} className={skin('arise-file-input__item', className)}
    render={(native, state) => <div {...native} tabIndex={state.disabled ? -1 : native.tabIndex} />}>
    {({ file }) => <><span className="arise-file-input__name">{file.name}</span>{children}</>}
  </VendorItem>;
}

export function FileInputItemRemove({ className, ...props }: FileInputItemRemoveProps) {
  return <VendorRemove {...safeHost(props, 'remove')} className={skin('arise-file-input__remove', className)} />;
}

/** One locally chosen file with a vendor-owned native form control. */
export const FileInput = Object.assign(FileInputRoot, {
  Trigger: FileInputTrigger, List: FileInputList, Item: FileInputItem, Remove: FileInputItemRemove,
});
