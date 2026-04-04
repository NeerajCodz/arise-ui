# Version System Reference

Versions define structural styling, shape language, and version-scoped token namespaces.

## Loading Model

```mermaid
flowchart TD
  A[version prop] --> B[Load component file]
  B --> C{Exists in src/ui/components/<version>}
  C -->|Yes| D[Render requested version]
  C -->|No| E[Fallback to default component]
  A --> F[Load version token map]
  F --> G[Inject prefixed CSS variables]
  G --> D
```

## Registry Matrix

The repository currently has multiple version registries.

| Version | Showcase Grid | Component Folder | Token Config | Version Doc |
| --- | --- | --- | --- | --- |
| `angular-corner` | Yes | Yes | Yes | Yes |
| `border` | Yes | Yes | Yes | Yes |
| `circuit-board` | Yes | Yes | Yes | Yes |
| `compact` | Yes | Yes | Yes | Yes |
| `data-panel` | Yes | Yes | Yes | Yes |
| `default` | Yes | Yes | Yes | Yes |
| `energy-shield` | Yes | Yes | Yes | Yes |
| `ghost` | Yes | Yes | Yes | Yes |
| `glass-morphism` | Yes | Yes | Yes | Yes |
| `holo-frame` | Yes | Yes | Yes | Yes |
| `honey-comb` | No | Yes | Yes | Yes |
| `large` | Yes | Yes | Yes | Yes |
| `matrix-grid` | Yes | Yes | Yes | Yes |
| `neon` | Yes | Yes | Yes | Yes |
| `padding` | Yes | Yes | Yes | Yes |
| `pill` | Yes | Yes | No | No |
| `quantum-gate` | Yes | Yes | Yes | Yes |
| `raised` | No | Yes | Yes | Yes |
| `tactical-hud` | Yes | Yes | Yes | Yes |
| `tech-panel` | Yes | Yes | Yes | Yes |
| `terminal-window` | Yes | Yes | Yes | Yes |

## Source of Truth by Concern

| Concern | Source file |
| --- | --- |
| Showcase runtime list | `src/pages/showcases/_components/VersionGrid.tsx` |
| Type union for version prop | `src/ui/types/common.ts` |
| Version token definitions | `src/ui/core/version-token-loader.ts` |
| Token JSON files | `src/ui/config/components/*.json` |
| Per-version spec docs | `docs/versions/*.md` |

## Practical Guidance

1. For showcase parity, choose versions that appear in `VersionGrid`.
2. For token-backed styling, choose versions with a corresponding JSON token file.
3. When adding a new version, update all registries that apply to your use case.

## Related Docs

- [`variants.md`](variants.md)
- [`versions/README.md`](versions/README.md)
- [`_base.md`](_base.md)

