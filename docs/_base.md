# Base Component Contract

This document defines the common behavior expected from all UI handlers and versioned components.

## Core Prop Model

| Prop | Layer | Typical values | Responsibility |
| --- | --- | --- | --- |
| `version` | Visual system | `default`, `neon`, `glass-morphism` | Selects component implementation and token namespace |
| `variant` | Semantic color | `default`, `success`, `destructive` | Selects color palette and semantic meaning |
| `type` / `uiType` | Rendering mode | `default`, `outline`, `ghost` | Selects style mode within component config |
| `size` | Scale | `xs`, `sm`, `md`, `lg`, `xl`, `2xl` | Selects dimensional map from config |
| `effects` | Optional effects | `on`, `off` | Enables visual effect modes where implemented |
| `className`, `style` | Consumer overrides | standard React props | Optional user-level adjustments |

## Render Pipeline

```mermaid
sequenceDiagram
  participant U as Consumer
  participant H as Handler (createHandler)
  participant C as Version Component
  participant V as Variant JSON
  participant P as VariantStyleProvider
  participant D as DOM

  U->>H: Render with version/variant/type/size
  H->>C: Dynamic import src/ui/components/<version>/<component>.tsx
  H->>V: Load src/ui/config/variants/<variant>.json
  H->>P: Build and inject CSS variables
  P->>D: Apply token variables
  C->>D: Render final component
```

## Handler Pattern

```tsx
import { createHandler } from '../core/create-handler';
import type { BaseUIProps } from '../types/common';
import type { ButtonProps } from '../types/components/button';

export const Button = createHandler<ButtonProps & BaseUIProps>({
  componentName: 'button',
  exportName: 'Button',
});
```

## CSS Variable Layers

| Layer | Source | Examples |
| --- | --- | --- |
| Global theme vars | `ColorProvider` + theme config | `--background`, `--foreground` |
| Base design aliases | `VariantStyleProvider` | `--df-bg`, `--df-accent`, `--df-border` |
| Version-prefixed tokens | `version-token-loader.ts` | `--ne-*`, `--tp-*`, `--gl-*` |
| Variant semantic aliases | variant JSON + resolver | success/warning/destructive token aliases |

## Accessibility Baseline

All new components should preserve:

1. Correct semantic HTML (`button`, `label`, `input`, etc.).
2. Keyboard navigation support for interactive elements.
3. Visible focus states.
4. ARIA attributes for non-native patterns.
5. Screen-reader labels for icon-only controls.

## Component Authoring Workflow

1. Add the handler in `src/ui/handlers/<component>.tsx`.
2. Add version implementations in `src/ui/components/<version>/<component>.tsx`.
3. Add or update version config where needed.
4. Export from `src/ui/index.ts`.
5. Add showcase page in `src/pages/showcases/<group>/`.
6. Register route in `src/router.tsx` and export in `src/pages/showcases/index.ts`.

## Validation Targets

| Target | Command |
| --- | --- |
| Type safety | `npm run lint` |
| Build output | `npm run build` |
| Variant color behavior | `npm run test:ui-colors` |

