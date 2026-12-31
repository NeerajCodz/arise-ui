import { createRef, type ComponentProps } from 'react';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, type ToolbarProps, type ToolbarButtonProps, type ToolbarGroupProps, type ToolbarInputProps, type ToolbarLinkProps, type ToolbarSeparatorProps } from '../../../src/ui/index';

type Same<A,B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Assert<A extends true> = A;
type IsAny<T> = 0 extends (1 & T) ? true : false;
export type RealToolbar = Assert<IsAny<typeof Toolbar> extends false ? true : false>;
export type ToolbarRootHost = Assert<Same<ToolbarProps['ref'], ComponentProps<'div'>['ref']>>;
export type ToolbarButtonHost = Assert<Same<ToolbarButtonProps['ref'], ComponentProps<'button'>['ref']>>;
export type ToolbarGroupHost = Assert<Same<ToolbarGroupProps['ref'], ComponentProps<'div'>['ref']>>;
export type ToolbarInputHost = Assert<Same<ToolbarInputProps['ref'], ComponentProps<'input'>['ref']>>;
export type ToolbarLinkHost = Assert<Same<ToolbarLinkProps['ref'], ComponentProps<'a'>['ref']>>;
export type ToolbarSeparatorHost = Assert<Same<ToolbarSeparatorProps['ref'], ComponentProps<'div'>['ref']>>;
export const toolbarNative = <Toolbar ref={createRef<HTMLDivElement>()} aria-label="Operations" dir="rtl" disabled={false} orientation="vertical" loop={false}
  className="caller-root" style={{padding:6}} onKeyDown={event=>event.preventDefault()}>
  <ToolbarGroup ref={createRef<HTMLDivElement>()} aria-labelledby="group-name" disabled={false}>
    <ToolbarButton type="button" ref={createRef<HTMLButtonElement>()} disabled focusableWhenDisabled={false}
      name="command" value="inspect" aria-label="Inspect" onClick={event=>event.currentTarget.blur()}>Inspect</ToolbarButton>
    <Toolbar.Button>Cancel</Toolbar.Button>
  </ToolbarGroup>
  <ToolbarInput ref={createRef<HTMLInputElement>()} name="filter" value="active" type="search" readOnly required form="operation-form"
    aria-describedby="help" onChange={event=>event.currentTarget.value}/>
  <ToolbarLink ref={createRef<HTMLAnchorElement>()} href="#guide" aria-label="Guide" onClick={event=>event.currentTarget.href}>Guide</ToolbarLink>
  <ToolbarSeparator ref={createRef<HTMLDivElement>()} />
</Toolbar>;
// @ts-expect-error fixed native root cannot substitute a different host
export const toolbarBadRender = <Toolbar render={<section/>} />;
// @ts-expect-error fixed root does not claim other visual families
export const toolbarBadVersion = <Toolbar version="neon" />;
// @ts-expect-error fixed root never creates another Tab stop
export const toolbarBadTab = <Toolbar tabindex={2} />;
// @ts-expect-error toolbar's role is vendor-owned
export const toolbarBadRole = <Toolbar role="menu" />;
// @ts-expect-error focus model is not contenteditable
export const toolbarBadEdit = <Toolbar contentEditable />;
// @ts-expect-error buttons cannot implicitly submit
export const toolbarBadAction = <Toolbar.Button type="submit" />;
// @ts-expect-error case alias cannot spoof native button action
export const toolbarBadAlias = <Toolbar.Button TYPE="submit" />;
// @ts-expect-error no alternate form submit behavior
export const toolbarBadActionUrl = <Toolbar.Button formAction="/submit" />;
// @ts-expect-error fixed input accepts only text/search caret hosts
export const toolbarBadInput = <Toolbar.Input type="hidden" />;
// @ts-expect-error a native input cannot contain markup
export const toolbarBadInputChild = <Toolbar.Input>bad</Toolbar.Input>;
// @ts-expect-error scope disabled state comes from vendor, not the raw aria alias
export const toolbarBadDisabled = <Toolbar.Input aria-disabled="true" />;
// @ts-expect-error fixed native link requires href
export const toolbarBadLink = <Toolbar.Link>Missing href</Toolbar.Link>;
// @ts-expect-error separator is not a Tab stop
export const toolbarBadDivider = <Toolbar.Separator tabIndex={0} />;
// @ts-expect-error separator has no content
export const toolbarBadDividerChild = <Toolbar.Separator>Not a control</Toolbar.Separator>;
// @ts-expect-error actual ref is an HTMLButtonElement
export const toolbarWrongRef = <Toolbar.Button ref={createRef<HTMLAnchorElement>()} />;
// @ts-expect-error vendor internal group disabled spoof not public
export const toolbarBadInternal = <Toolbar.Button groupDisabled={true} />;


// Conditional rendering is the supported typed visibility model for subparts.
export const toolbarVisibleRoot = <Toolbar hidden inert><Toolbar.Button>Later</Toolbar.Button></Toolbar>;
// @ts-expect-error a hidden action must be conditionally rendered
export const toolbarHiddenAction = <Toolbar.Button hidden>Later</Toolbar.Button>;
// @ts-expect-error an inert link must be conditionally rendered
export const toolbarInertLink = <Toolbar.Link href="#ref" inert>Later</Toolbar.Link>;
// @ts-expect-error a hidden group must be conditionally rendered
export const toolbarHiddenGroup = <Toolbar.Group hidden/>;
// @ts-expect-error an inert field must be conditionally rendered
export const toolbarInertInput = <Toolbar.Input inert/>;
// @ts-expect-error raw class cannot bypass className
export const toolbarRawClass = <Toolbar class="not-the-skin"/>;
// @ts-expect-error native linked label must use its canonical name
export const toolbarRawLinkedName = <Toolbar {...{'ARIA-LABELLEDBY':'foreign'}}/>;
// @ts-expect-error native href must use its canonical name
export const toolbarRawHref = <Toolbar.Link href="#ref" HREF="#foreign">Reference</Toolbar.Link>;
// @ts-expect-error native form value must use its canonical name
export const toolbarRawValue = <Toolbar.Input value="ordinary" VALUE="foreign"/>;
