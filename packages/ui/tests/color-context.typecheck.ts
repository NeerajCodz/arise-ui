// Compile-only public API consumer, checked by the root TypeScript check.
import { useColors, type ColorContextValue } from '@arise-ui/ui';

type HookColorContext = ReturnType<typeof useColors>;

export function acceptsHookContext(context: HookColorContext): ColorContextValue {
  return context;
}

export function acceptsPublicContext(context: ColorContextValue): HookColorContext {
  return context;
}

export function readsPublicColorData(context: ColorContextValue): string | undefined {
  return context.colors?.primary.base;
}

export function readsConfiguredTheme(context: ColorContextValue): string {
  return context.config.defaults.theme;
}
