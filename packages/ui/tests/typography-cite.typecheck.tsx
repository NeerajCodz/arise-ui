// Public source type canary; quote citation does not broaden other parts' API.
import { createRef, type ComponentProps } from 'react';
import { Typography, type TypographyBlockquoteProps } from '@arise-ui/ui';

type Assert<T extends true> = T;
type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
export type NativeCitation = Assert<Same<NonNullable<ComponentProps<typeof Typography.Blockquote>['cite']>, string>>;

const props: TypographyBlockquoteProps = { version: 'padding', cite: 'https://example.test/quotation' };
export const quote = <Typography.Blockquote {...props} ref={createRef<HTMLElement>()}>Quoted text</Typography.Blockquote>;
export const optionalCitation = <Typography.Blockquote>Quoted text</Typography.Blockquote>;
// @ts-expect-error A native citation attribute takes a string URL.
export const invalidCitation = <Typography.Blockquote cite={42} />;
// @ts-expect-error Citation is quote-specific, not a generic typography control.
export const invalidHeading = <Typography.H1 cite="https://example.test/quotation" />;
