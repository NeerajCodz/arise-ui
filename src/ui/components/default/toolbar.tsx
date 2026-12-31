'use client';

import { createContext, useContext, type ComponentPropsWithRef, type JSX, type MouseEvent } from 'react';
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
  'data-slot', 'data-orientation', 'aria-orientation', 'groupDisabled', 'class'] as const;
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
const canonicalNames = ['style', 'aria-label', 'aria-labelledby'] as const;
const canonicalInput = [...canonicalNames, 'name', 'value'] as const;
const canonicalLink = [...canonicalNames, 'href'] as const;

type Case<K extends string> = K | Lowercase<K> | Uppercase<K>;
// Hide commands by rendering them conditionally. JS visibility props still keep
// their native meaning, but the command is not registered with vendor focus.
type ConditionalAction<Props> = Omit<Props, 'hidden' | 'inert'> & { hidden?: never; inert?: never };
type Hosts<Tag extends keyof JSX.IntrinsicElements, Owned extends string, Options extends string = never,
  Canonical extends string = typeof canonicalNames[number]> =
  Omit<ComponentPropsWithRef<Tag>, Case<Owned> | Exclude<Case<Options>, Options> | Uppercase<Canonical>> &
  { [Key in Case<Owned> | Exclude<Case<Options>, Options> | Uppercase<Canonical>]?: never };

export type ToolbarProps = Hosts<'div', typeof rootOwned[number], typeof rootOptions[number]> & {
  orientation?: 'horizontal' | 'vertical';
  loop?: boolean;
  disabled?: boolean;
};
export type ToolbarButtonProps = ConditionalAction<Omit<Hosts<'button', typeof buttonOwned[number], typeof buttonOptions[number]>, 'type'> & {
  type?: 'button';
  focusableWhenDisabled?: boolean;
}>;
export type ToolbarGroupProps = ConditionalAction<Hosts<'div', typeof groupOwned[number], typeof groupOptions[number]> & { disabled?: boolean }>;
/** The toolbar text field supports native caret navigation, never an action or hidden input. */
export type ToolbarInputProps = ConditionalAction<Omit<Hosts<'input', typeof inputOwned[number], typeof inputOptions[number], typeof canonicalInput[number]>, 'type'> & {
  type?: 'text' | 'search';
  focusableWhenDisabled?: boolean;
}>;
export type ToolbarLinkProps = ConditionalAction<Omit<Hosts<'a', typeof linkOwned[number], never, typeof canonicalLink[number]>, 'href'> & { href: string }>;
export type ToolbarSeparatorProps = Hosts<'div', typeof separatorOwned[number]>;

function clean<T extends object>(props: T, owned: readonly string[], options: readonly string[] = [],
  canonical: readonly string[] = canonicalNames): T {
  const reserved = new Set([...owned, ...options].map(key => key.toLowerCase()));
  const result = { ...props };
  for (const key of Object.keys(result)) {
    const name = key.toLowerCase();
    if (reserved.has(name) || (key !== name && canonical.includes(name))) {
      delete (result as Record<string, unknown>)[key];
    }
  }
  return result;
}
const classes = (base: string, extra?: string) => extra ? base + ' ' + extra : base;

type Visibility = Pick<ComponentPropsWithRef<'div'>, 'hidden' | 'inert'>;
type Scope = {
  excluded: boolean;
  rootDisabled: boolean;
  groupDisabled: boolean;
  orientation: 'horizontal' | 'vertical';
};
const ToolbarScope = createContext<Scope>({
  excluded: false, rootDisabled: false, groupDisabled: false, orientation: 'horizontal',
});
const isExcluded = (scope: Scope, props: Visibility) => scope.excluded || !!(props.hidden || props.inert);
function stopDisabledAction(event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
}
function excludedState(scope: Scope, slot: 'button' | 'input' | 'link', ownDisabled?: boolean, focusableWhenDisabled?: boolean) {
  const disabled = scope.rootDisabled || scope.groupDisabled || !!ownDisabled;
  const nativeDisabled = disabled && focusableWhenDisabled === false;
  return {
    disabled, nativeDisabled, attrs: {
      'data-slot': 'toolbar-' + slot, 'data-orientation': scope.orientation,
      'data-disabled': disabled ? '' : undefined,
      'aria-disabled': disabled && !nativeDisabled ? true : undefined,
      tabIndex: -1,
    },
  };
}

function ToolbarRoot({ className, orientation, loop, disabled, ...props }: ToolbarProps) {
  const scope: Scope = { orientation: orientation === 'vertical' ? 'vertical' : 'horizontal',
    rootDisabled: !!disabled, excluded: false, groupDisabled: false };
  return <ToolbarScope.Provider value={scope}>
    <VendorToolbar {...clean(props, rootOwned, rootOptions)} orientation={orientation}
      loop={loop} disabled={disabled} className={classes('arise-toolbar', className)} />
  </ToolbarScope.Provider>;
}
export function ToolbarButton({ className, disabled, focusableWhenDisabled, ...props }: ToolbarButtonProps) {
  const scope = useContext(ToolbarScope);
  const safe = clean(props, buttonOwned, buttonOptions);
  const styling = classes('arise-toolbar__button', className);
  if (isExcluded(scope, safe)) {
    const state = excludedState(scope, 'button', disabled, focusableWhenDisabled);
    return <button {...safe} {...state.attrs} type="button" disabled={state.nativeDisabled || undefined}
      onClick={state.disabled ? stopDisabledAction : safe.onClick} className={styling} />;
  }
  return <VendorToolbarButton {...safe} type="button" disabled={disabled}
    focusableWhenDisabled={focusableWhenDisabled} className={styling} />;
}
export function ToolbarGroup({ className, disabled, children, ...props }: ToolbarGroupProps) {
  const parent = useContext(ToolbarScope);
  const safe = clean(props, groupOwned, groupOptions);
  const groupDisabled = parent.groupDisabled ? true : disabled;
  const scope: Scope = { ...parent, excluded: isExcluded(parent, safe), groupDisabled: !!groupDisabled };
  return <VendorToolbarGroup {...safe} disabled={groupDisabled} className={classes('arise-toolbar__group', className)}>
    <ToolbarScope.Provider value={scope}>{children}</ToolbarScope.Provider>
  </VendorToolbarGroup>;
}
export function ToolbarInput({ className, disabled, focusableWhenDisabled, type, ...props }: ToolbarInputProps) {
  const scope = useContext(ToolbarScope);
  const safe = clean(props, inputOwned, inputOptions, canonicalInput);
  const styling = classes('arise-toolbar__input', className);
  const inputType = type === 'search' ? 'search' : 'text';
  if (isExcluded(scope, safe)) {
    const state = excludedState(scope, 'input', disabled, focusableWhenDisabled);
    return <input {...safe} {...state.attrs} type={inputType} disabled={state.nativeDisabled || undefined}
      readOnly={state.disabled && !state.nativeDisabled ? true : safe.readOnly}
      onClick={state.disabled ? stopDisabledAction : safe.onClick} className={styling} />;
  }
  return <VendorToolbarInput {...safe} type={inputType} disabled={disabled}
    focusableWhenDisabled={focusableWhenDisabled} className={styling} />;
}
export function ToolbarLink({ className, ...props }: ToolbarLinkProps) {
  const scope = useContext(ToolbarScope);
  const safe = clean(props, linkOwned, [], canonicalLink);
  const styling = classes('arise-toolbar__link', className);
  if (isExcluded(scope, safe)) {
    const state = excludedState(scope, 'link');
    return <a {...safe} {...state.attrs} onClick={state.disabled ? stopDisabledAction : safe.onClick} className={styling} />;
  }
  return <VendorToolbarLink {...safe} className={styling} />;
}
export function ToolbarSeparator({ className, ...props }: ToolbarSeparatorProps) {
  return <VendorToolbarSeparator {...clean(props, separatorOwned)} className={classes('arise-toolbar__separator', className)} />;
}

/**
 * Default-only native controls; Vercel owns visible commands' roving focus.
 * Render commands conditionally rather than passing hidden/inert to individual
 * parts or groups. JS compatibility preserves native hidden/inert and form data,
 * but crossing that boundary may remount the control and reset uncontrolled
 * input state; keep a controlled value for dynamic commands.
 */
export const Toolbar = Object.assign(ToolbarRoot, {
  Button: ToolbarButton, Group: ToolbarGroup, Input: ToolbarInput,
  Link: ToolbarLink, Separator: ToolbarSeparator,
});
