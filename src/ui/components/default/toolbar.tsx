'use client';

import type { ComponentPropsWithRef, JSX } from 'react';
import {
  Toolbar as VendorToolbar,
  ToolbarButton as VendorToolbarButton,
  ToolbarGroup as VendorToolbarGroup,
  ToolbarInput as VendorToolbarInput,
  ToolbarLink as VendorToolbarLink,
  ToolbarSeparator as VendorToolbarSeparator,
} from '@ui-sdk/react/toolbar';

// These fixed hosts are not the vendor's polymorphic render surface. Reserve
// the actual primitive-owned native and data attributes, including HTML case
// aliases used by JS/spread callers. All other native caller props survive.
const structure = ['render', 'asChild', 'role', 'tabIndex', 'contentEditable',
  'data-slot', 'data-orientation', 'aria-orientation', 'groupDisabled'] as const;
const state = ['aria-disabled', 'data-disabled'] as const;
const rootOwned = [...structure, ...state, 'controller', 'debug'] as const;
const buttonOwned = [...structure, ...state, 'type', 'formAction', 'formEncType',
  'formMethod', 'formNoValidate', 'formTarget'] as const;
const groupOwned = [...structure, ...state, 'dangerouslySetInnerHTML'] as const;
const inputOwned = [...structure, ...state, 'children', 'dangerouslySetInnerHTML'] as const;
const linkOwned = [...structure, ...state, 'disabled', 'focusableWhenDisabled'] as const;
const separatorOwned = [...structure, ...state, 'children', 'dangerouslySetInnerHTML'] as const;
const rootOptions = ['orientation', 'loop', 'disabled'] as const;
const buttonOptions = ['disabled', 'focusableWhenDisabled'] as const;
const inputOptions = ['disabled', 'focusableWhenDisabled', 'type'] as const;
const groupOptions = ['disabled'] as const;

type Case<K extends string> = K | Lowercase<K> | Uppercase<K>;
type Hosts<Tag extends keyof JSX.IntrinsicElements, Owned extends string, Options extends string = never> =
  Omit<ComponentPropsWithRef<Tag>, Case<Owned> | Exclude<Case<Options>, Options>> &
  { [Key in Case<Owned> | Exclude<Case<Options>, Options>]?: never };

export type ToolbarProps = Hosts<'div', typeof rootOwned[number], typeof rootOptions[number]> & {
  orientation?: 'horizontal' | 'vertical';
  loop?: boolean;
  disabled?: boolean;
};
export type ToolbarButtonProps = Omit<Hosts<'button', typeof buttonOwned[number], typeof buttonOptions[number]>, 'type'> & {
  type?: 'button';
  focusableWhenDisabled?: boolean;
};
export type ToolbarGroupProps = Hosts<'div', typeof groupOwned[number], typeof groupOptions[number]> & { disabled?: boolean };
/** The toolbar text field supports native caret navigation, never an action or hidden input. */
export type ToolbarInputProps = Omit<Hosts<'input', typeof inputOwned[number], typeof inputOptions[number]>, 'type'> & {
  type?: 'text' | 'search';
  focusableWhenDisabled?: boolean;
};
export type ToolbarLinkProps = Omit<Hosts<'a', typeof linkOwned[number]>, 'href'> & { href: string };
export type ToolbarSeparatorProps = Hosts<'div', typeof separatorOwned[number]>;

function clean<T extends object>(props: T, owned: readonly string[], options: readonly string[] = []): T {
  const reserved = new Set([...owned, ...options].map(key => key.toLowerCase()));
  const result = { ...props };
  for (const key of Object.keys(result)) {
    if (reserved.has(key.toLowerCase())) delete (result as Record<string, unknown>)[key];
  }
  return result;
}
const classes = (base: string, extra?: string) => extra ? base + ' ' + extra : base;

function ToolbarRoot({ className, orientation, loop, disabled, ...props }: ToolbarProps) {
  return <VendorToolbar {...clean(props, rootOwned, rootOptions)} orientation={orientation}
    loop={loop} disabled={disabled} className={classes('arise-toolbar', className)} />;
}
export function ToolbarButton({ className, disabled, focusableWhenDisabled, ...props }: ToolbarButtonProps) {
  return <VendorToolbarButton {...clean(props, buttonOwned, buttonOptions)} type="button"
    disabled={disabled} focusableWhenDisabled={focusableWhenDisabled}
    className={classes('arise-toolbar__button', className)} />;
}
export function ToolbarGroup({ className, disabled, ...props }: ToolbarGroupProps) {
  return <VendorToolbarGroup {...clean(props, groupOwned, groupOptions)} disabled={disabled}
    className={classes('arise-toolbar__group', className)} />;
}
export function ToolbarInput({ className, disabled, focusableWhenDisabled, type, ...props }: ToolbarInputProps) {
  return <VendorToolbarInput {...clean(props, inputOwned, inputOptions)} type={type === 'search' ? 'search' : 'text'}
    disabled={disabled} focusableWhenDisabled={focusableWhenDisabled}
    className={classes('arise-toolbar__input', className)} />;
}
export function ToolbarLink({ className, ...props }: ToolbarLinkProps) {
  return <VendorToolbarLink {...clean(props, linkOwned)} className={classes('arise-toolbar__link', className)} />;
}
export function ToolbarSeparator({ className, ...props }: ToolbarSeparatorProps) {
  return <VendorToolbarSeparator {...clean(props, separatorOwned)} className={classes('arise-toolbar__separator', className)} />;
}

/** Default-only, fixed native controls; Vercel owns their actual roving focus. */
export const Toolbar = Object.assign(ToolbarRoot, {
  Button: ToolbarButton, Group: ToolbarGroup, Input: ToolbarInput,
  Link: ToolbarLink, Separator: ToolbarSeparator,
});
