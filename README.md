# Cyberpunk UI System

Cyberpunk UI System is a React + TypeScript component platform that renders a shared component API across multiple visual versions and semantic variants.

## Documentation

| Document | Purpose |
| --- | --- |
| [`docs/README.md`](docs/README.md) | Documentation index |
| [`docs/_base.md`](docs/_base.md) | Base component contract |
| [`docs/variants.md`](docs/variants.md) | Variant system reference |
| [`docs/versions.md`](docs/versions.md) | Version system reference |
| [`docs/versions/README.md`](docs/versions/README.md) | Per-version specification index |
| [`SETUP_SUMMARY.md`](SETUP_SUMMARY.md) | Local setup and operational notes |

## Quick Start

### Prerequisites

- Node.js 20+
- npm 10+ or Bun 1.3+

### Install and run

```bash
# npm
npm install
npm run dev

# bun
bun install
bun run dev
```

The dev server runs on `http://localhost:3000`.

## Scripts

| Script | Command | Description |
| --- | --- | --- |
| Dev server | `npm run dev` | Start Vite dev server |
| Type check | `npm run lint` | Run TypeScript check (`tsc --noEmit`) |
| Production build | `npm run build` | Build production assets into `dist/` |
| Preview build | `npm run preview` | Serve production build locally |
| UI color test | `npm run test:ui-colors` | Execute color rendering tests |
| Clean output | `npm run clean` | Remove `dist/` (uses `rm -rf`) |

## Runtime Architecture

```mermaid
flowchart LR
  A[main.tsx] --> B[App]
  B --> C[ThemeProvider]
  C --> D[ColorProvider]
  D --> E[AppRouter]
  E --> F[Showcase Pages]
  F --> G[UI Handlers]
  G --> H[Version Components]
  G --> I[Variant JSON]
  D --> J[Global CSS Variables]
```

## Design Model

| Layer | Prop | Example | Responsibility |
| --- | --- | --- | --- |
| Version | `version` | `neon` | Structural identity and version-specific visuals |
| Variant | `variant` | `success` | Semantic color palette and role |
| Type | `type` or `uiType` | `outline` | Component rendering style |
| Size | `size` | `md` | Dimensional scale |

```tsx
import { Button } from '@/ui';

export function DeployButton() {
  return (
    <Button version="neon" variant="success" type="outline" size="md">
      Deploy
    </Button>
  );
}
```

## Routing

| Route | Screen |
| --- | --- |
| `/` | Showcase index |
| `/ui` | Showcase index |
| `/showcases` | Showcase index alias |
| `/panels` | Legacy panels gallery |
| `/elements` | Legacy elements gallery |
| `/ui/:component` | Component showcase |
| `/showcases/:component` | Component showcase alias |

## Version Catalogs

The repository currently has multiple version registries.

| Registry | Source | Entries | Notes |
| --- | --- | --- | --- |
| Showcase runtime list | `src/pages/showcases/_components/VersionGrid.tsx` | 19 | Includes `pill` |
| Component implementation folders | `src/ui/components/*` | 21 | Includes `pill`, `honey-comb`, `raised` |
| Token config files | `src/ui/config/components/*.json` | 20 | Includes `honey-comb`, `raised`; excludes `pill` |

## Project Structure

```text
src/
  App.tsx
  main.tsx
  router.tsx
  pages/
    showcases/
  ui/
    components/
    config/
      components/
      variants/
    core/
    handlers/
    providers/
```

