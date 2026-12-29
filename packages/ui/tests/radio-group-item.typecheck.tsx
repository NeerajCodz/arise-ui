// Compile-only public entry consumer; root TypeScript checks this file.
import { createRef, type ComponentProps } from 'react';
import { RadioGroup, RadioGroupItem } from '@arise-ui/ui';

type IsAny<T> = 0 extends (1 & T) ? true : false;
type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Assert<T extends true> = T;

export type NamedItemIsTyped = Assert<IsAny<typeof RadioGroupItem> extends false ? true : false>;
export type NamedItemMatchesCompound = Assert<Same<typeof RadioGroupItem, typeof RadioGroup.Item>>;
export type NamedItemValueIsString = Assert<Same<ComponentProps<typeof RadioGroupItem>['value'], string>>;

export const radioControls = <RadioGroup defaultValue="first">
  <RadioGroupItem value="first" ref={createRef<HTMLButtonElement>()} version="neon" />
  <RadioGroup.Item value="second" ref={createRef<HTMLButtonElement>()} disabled />
</RadioGroup>;

// @ts-expect-error Radix RadioGroup items require a value.
export const missingValue = <RadioGroupItem />;
// @ts-expect-error Radix uses string radio values.
export const numericValue = <RadioGroupItem value={42} />;
// @ts-expect-error The forwarded ref is a native button, not a div.
export const incorrectRef = <RadioGroupItem value="third" ref={createRef<HTMLDivElement>()} />;
