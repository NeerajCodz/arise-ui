# Variant System Reference

Variants are the semantic color layer. They control tone and intent without changing component geometry.

## Variant Resolution Flow

```mermaid
flowchart LR
  A[variant prop] --> B[Load src/ui/config/variants/<variant>.json]
  B --> C[Normalize color shape]
  C --> D[createVariantCssVariables]
  D --> E[Inject CSS custom properties]
  E --> F[Component renders with current version]
```

## Catalog

| Variant | Intent | Token style |
| --- | --- | --- |
| `default` | Neutral baseline | Slate token map (`background`, `border`, `text`) |
| `primary` | Primary action | Cyan direct colors (`base`, `foreground`, `border`) |
| `secondary` | Secondary action | Slate direct colors |
| `accent` | Highlighted action | Purple direct colors |
| `neutral` | Low-emphasis neutral block | Dark slate direct colors |
| `info` | Informational state | Blue/cyan semantic token map |
| `success` | Success state | Green semantic token map |
| `warning` | Warning state | Amber/yellow semantic token map |
| `destructive` | Destructive/error action | Red semantic token map |
| `inverse` | Inverted contrast | Light background with dark text |
| `danger-soft` | Soft destructive emphasis | Transparent red with red foreground |
| `warning-soft` | Soft warning emphasis | Transparent amber with amber foreground |
| `success-soft` | Soft success emphasis | Transparent green with green foreground |

## Variant File Shapes

Two shapes are supported by the resolver.

### Semantic token shape

```json
{
  "colors": {
    "background": "var(--red-900)",
    "backgroundHover": "var(--red-800)",
    "border": "var(--red-600)",
    "text": "var(--red-100)"
  },
  "accent": {
    "primary": "var(--red-500)",
    "glow": "var(--red-400)"
  }
}
```

### Direct color shape

```json
{
  "name": "accent",
  "colors": {
    "base": "#8b5cf6",
    "foreground": "#ffffff",
    "border": "#7c3aed",
    "glow": "#a78bfa"
  }
}
```

## Runtime Expectations

| Expectation | Description |
| --- | --- |
| Fallback | Unknown variants fall back to `default` colors |
| Normalization | Variant objects are normalized to a shared `VariantColors` shape |
| Semantic aliases | Success/warning/destructive aliases are mapped for broad component compatibility |
| Version awareness | Variant variables are mirrored into version-prefixed token namespaces |

## Usage

```tsx
import { Button } from '@/ui';

export function ActionBar() {
  return (
    <>
      <Button variant="default">Cancel</Button>
      <Button variant="warning">Review</Button>
      <Button variant="destructive">Delete</Button>
    </>
  );
}
```

## Adding a Variant

1. Create `src/ui/config/variants/<slug>.json`.
2. Add the slug to `Variant` in `src/ui/types/common.ts`.
3. Register the slug in any UI controls that expose variant selection.
4. Verify with `npm run test:ui-colors`.

