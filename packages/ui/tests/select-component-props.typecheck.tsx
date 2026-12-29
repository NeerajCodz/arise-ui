// Compile-only consumer contract through the public SDK source entry.
import { createRef, type ComponentProps } from 'react';
import { Select, type SelectRootComponentProps, type SelectItemComponentProps, type SelectProps, type SelectItemProps } from '@arise-ui/ui';

type IsAny<T> = 0 extends (1 & T) ? true : false;
type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Assert<T extends true> = T;

export type RootIsTyped = Assert<IsAny<SelectRootComponentProps> extends false ? true : false>;
export type ItemIsTyped = Assert<IsAny<SelectItemComponentProps> extends false ? true : false>;
export type RootMatchesComponent = Assert<Same<SelectRootComponentProps, ComponentProps<typeof Select>>>;
export type ItemMatchesCompound = Assert<Same<SelectItemComponentProps, ComponentProps<typeof Select.Item>>>;
export type RootValueIsString = Assert<Same<NonNullable<SelectRootComponentProps['value']>, string>>;
export type RootDefaultValueIsString = Assert<Same<NonNullable<SelectRootComponentProps['defaultValue']>, string>>;
export type ItemValueIsString = Assert<Same<SelectItemComponentProps['value'], string>>;
export type RootCallbackUsesString = Assert<Same<Parameters<NonNullable<SelectRootComponentProps['onValueChange']>>[0], string>>;
export type RootHasNoInventedOptions = Assert<Same<Extract<keyof SelectRootComponentProps, 'options' | 'multiple' | 'searchable'>, never>>;

// The older declarations stay available unchanged for compatibility. These
// type-only checks do not claim the legacy fields work at runtime.
export type LegacyRootRetainsNumber = Assert<number extends NonNullable<SelectProps['value']> ? true : false>;
export type LegacyItemRetainsNumber = Assert<number extends SelectItemProps['value'] ? true : false>;
export type LegacyRootRetainsMetadata = Assert<Same<Extract<keyof SelectProps, 'options' | 'multiple' | 'searchable'>, 'options' | 'multiple' | 'searchable'>>;

const rootProps: SelectRootComponentProps = { value: 'alpha', version: 'neon', onValueChange: value => { value.toUpperCase(); } };
const itemProps: SelectItemComponentProps = { value: 'alpha', disabled: false, textValue: 'Alpha', ref: createRef<HTMLDivElement>() };

export const controls = <Select {...rootProps}>
  <Select.Trigger><Select.Value placeholder="Select an item" /></Select.Trigger>
  <Select.Content><Select.Item {...itemProps}>Alpha</Select.Item></Select.Content>
</Select>;

// @ts-expect-error The real Select root uses strings, not numeric values.
export const numericRoot: SelectRootComponentProps = { value: 42 };
// @ts-expect-error The real Select item requires a string value.
export const numericItem: SelectItemComponentProps = { value: 42 };
// @ts-expect-error Item value is required by the rendered compound item.
export const missingItemValue: SelectItemComponentProps = {};
// @ts-expect-error Radix root does not implement an options array.
export const inventedOptions: SelectRootComponentProps = { options: [] };
// @ts-expect-error Radix root does not implement multiple selection.
export const inventedMultiple: SelectRootComponentProps = { multiple: true };
// @ts-expect-error Radix root does not implement searchable options.
export const inventedSearchable: SelectRootComponentProps = { searchable: true };
