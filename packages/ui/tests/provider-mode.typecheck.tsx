// Compile-only consumer contract through the public source entry. The
// equality assertions also catch mismatches when the app is not strict yet.
import type { ComponentProps } from 'react';
import { ThemeProvider, UIProvider, useTheme, type ThemeMode, type UIProviderProps } from '@arise-ui/ui';

type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Assert<T extends true> = T;
type StandaloneMode = NonNullable<ComponentProps<typeof ThemeProvider>['defaultMode']>;
type CompositeMode = NonNullable<UIProviderProps['defaultMode']>;
type RenderedCompositeMode = NonNullable<ComponentProps<typeof UIProvider>['defaultMode']>;

export type StandaloneModeMatchesTheme = Assert<Same<StandaloneMode, ThemeMode>>;
export type CompositeModeMatchesTheme = Assert<Same<CompositeMode, ThemeMode>>;
export type CompositeComponentMatchesProps = Assert<Same<RenderedCompositeMode, CompositeMode>>;
export type SetterModeMatchesTheme = Assert<Same<Parameters<ReturnType<typeof useTheme>['setMode']>[0], ThemeMode>>;

export const standaloneCyan = <ThemeProvider defaultMode="cyan"><span>Standalone</span></ThemeProvider>;
export const compositeCyan = <UIProvider defaultMode="cyan"><span>Composite</span></UIProvider>;
// @ts-expect-error Arbitrary values are not theme modes.
export const invalidCompositeMode = <UIProvider defaultMode="invalid-theme"><span>Invalid</span></UIProvider>;
