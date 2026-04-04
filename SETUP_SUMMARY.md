# Setup Summary

This document records the current local development setup and the expected operational flow for this repository.

## Environment

| Item | Value |
| --- | --- |
| Runtime | Node.js (primary), Bun (optional) |
| Package manifests | `package-lock.json`, `bun.lock` |
| Build tool | Vite |
| Language | TypeScript |
| Default dev URL | `http://localhost:3000` |

## Installation

```bash
# npm
npm install

# bun
bun install
```

## Common Commands

| Goal | Command |
| --- | --- |
| Start dev server | `npm run dev` |
| Type check | `npm run lint` |
| Build production assets | `npm run build` |
| Preview production build | `npm run preview` |
| Run UI color tests | `npm run test:ui-colors` |

## UI System Entry Points

| Path | Purpose |
| --- | --- |
| `src/ui/index.ts` | Public exports for components, types, and providers |
| `src/ui/handlers/` | Dynamic handler wrappers used by consumers |
| `src/ui/components/` | Version-specific component implementations |
| `src/ui/config/components/` | Version token sources |
| `src/ui/config/variants/` | Variant color definitions |
| `src/pages/showcases/` | Interactive showcase pages |

## Notes

1. Version registries are currently split between runtime showcase lists, component folders, and token config files. See [`docs/versions.md`](docs/versions.md) for the compatibility matrix.
2. The `clean` script uses `rm -rf dist`, which is shell-dependent.
3. Theme and variant CSS variables are injected by providers at runtime; see [`docs/_base.md`](docs/_base.md).

