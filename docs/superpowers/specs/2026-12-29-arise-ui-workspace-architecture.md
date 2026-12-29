# Arise UI — workspace architecture

**Status:** Incremental implementation design. This describes the target architecture, not a completed migration.
**Baseline:** Arise UI `cc245a4ed8bfaa3fd10e1cc15148b73b0eafe783`; Nothing UI reference `e278908583fae5d6180486e3533b721db216b144` ([reference contract](https://github.com/NeerajCodz/nothing-ui/blob/e278908583fae5d6180486e3533b721db216b144/docs/architecture.md)).

## Goal

Build Arise into a reusable UI system with a web component library, a single documentation and component explorer app, portable design tokens, a typed registry, and eventual offline copy-in and package distribution. The visual direction is an original game-system interface inspired by the Solo Leveling system aesthetic: luminous indigo/cyan accents over dark ink surfaces, deliberate angular frames, layered status and notification panels, crisp information hierarchy, and restrained motion. Do not reproduce franchise images, symbols, dialogue, or screen assets. The system must be useful independently of any franchise.

Preserve the existing component implementations and all 21 visual families. Build on top of verified assets rather than replacing the repository with a starter template.

## Current implementation and migration constraints

The baseline is a single Vite/React/Tailwind application, not yet a packaged SDK. It contains:

- `src/ui/components/{_base,_shared,<family>}` with distinct visual families and shared primitives;
- 21 actual family directories: angular-corner, border, circuit-board, compact, data-panel, default, energy-shield, ghost, glass-morphism, holo-frame, honey-comb, large, matrix-grid, neon, padding, pill, quantum-gate, raised, tactical-hud, tech-panel and terminal-window;
- 47 component handler TSX files in `src/ui/handlers`, and 48 showcase TSX files under `src/pages/showcases` excluding shared showcase helpers (includes the index);
- `src/ui/index.ts` mixes handler-based and default-only exports. A dynamic handler existing does not prove every family implements every component;
- token/color infrastructure under `src/ui/config`, `src/ui/core` and `src/ui/providers`: the version-token loader currently lists 20 families and has no pill config, while the open-ended Version type omits explicit honey-comb and raised entries. Preserve the distinction between directory presence, supported dispatch and verified rendering;
- one tracked focused color-rendering test. There is no root workspace package topology, component registry, offline CLI, package build or CI workflow at this baseline;
- both Bun and npm lockfiles; the foundation review found Bun's lock stale for two direct dependencies. The npm lock is the candidate locked baseline matching root declarations, not yet a verified installation. The attempted npm ci was canceled after integrity failures; no successful install or build is established. Stale AI Studio README/metadata and a Vite define for a Gemini API key also remain. Remove unused scaffolding only after reviewing imports and dependencies; do not require or expose an API key for the UI library or docs;
- a remote Google Fonts stylesheet in app CSS, but no tracked SVG/image/font assets. Provide reliable system fallback and do not silently acquire external art or embed font files without provenance.

### Approaches

1. Rewrite in a new starter repo. Rejected: risks losing existing visual families, behavior, styles and source history.
2. Keep a single app and only rename it. Useful for a demo but fails the reusable package, catalog and offline installer goal.
3. Incrementally extract packages around the existing source (chosen direction). Preserve the current app source and entrypoint while adding package boundaries and real tests. Prove the baseline build before claiming compatibility and remove transition shims only after consumers move. Avoid deep new imports into legacy application internals.

## Package boundaries

The proposed internal scope is `@arise-ui/*`. Package entrypoint names below are design targets, not assertions that the packages already exist. Only one final aggregate distribution package is intended; its public npm name and release authorization are separate from implementation.

| Path | Responsibility | Allowed internal dependencies |
| --- | --- | --- |
| `packages/core` | Framework-free TypeScript: color normalization, geometry, pure validation/formatting | none |
| `packages/tokens` | Canonical semantic tokens, themes, family catalog/metadata, CSS and JSON generation; native values where applicable | none |
| `packages/icons` | Original geometric icon metadata and rendering adapters | none; adapter peer dependencies only |
| `packages/ui` | Web React/DOM components, Radix interaction semantics, providers and styles; existing component families | core, tokens, icons |
| `packages/ui-native` | Native tokens and verified React Native primitives; no web implementation imports | core, tokens, icons/native |
| `packages/registry` | Pure typed component/catalog metadata, source/dependency declarations, validation and maturity | tokens/core only when needed; never execute UI components |
| `packages/cli` | Offline template resolution, project detection, safe file planning/writing, init/add/list/doctor | registry and generated templates |
| `apps/ui` | Sole docs application: overview, component explorer, interactive family/variant playgrounds, installation snippets and maturity disclosures | public entries of UI, tokens, registry, icons; native docs are descriptions only until native coverage exists |
| final aggregate distribution | Library entry points, CSS, CLI bundle and generated declarations | approved package entrypoints |

The aggregate package does not import the docs app. The native package never imports web-only React/radix/DOM modules. Core, tokens and registry are testable with no browser. The registry identifies the actual supported family/component pairs and reports default-only/missing cases rather than synthesizing parity. An unsupported requested family uses an explicit documented fallback or error; the existing fallback behavior is retained during migration and tested before changing it.

### Headless behavior compatibility

`@arise-ui/ui` is currently a private source entry for Arise's own components, not a published SDK or a replacement for the headless behavior library. The current ButtonBase uses a native button or Radix Slot. Nothing UI's pinned reference uses `@ui-sdk/react/button` for its Button and `@ui-sdk/react` primitives for its overlays. The workspace target follows that reference; headless dependency and behavior parity are not established.

After the existing locked install and browser build pass, evaluate one isolated Button adapter against the reference headless primitive. Compare the base and `angular-corner` Button without switching the shared base for all families. Preserve the current API and styling. Verify native default `button`, explicit `submit` and `reset`, pointer and keyboard activation, loading and disabled states, refs and event composition, and one real anchor for the existing `asChild` path. Treat any existing behavior defect as a separately reviewed correction, not a compatibility expectation. Continue using native/Radix behavior outside the canary until the evidence supports a separate migration.

Keep the System showcase's sample notices silent. For a future event-driven notice, mount an empty polite status region before the event, then update that same node without moving focus or adding a second live announcement. Static markup does not prove speech; record a real browser and screen-reader observation before claiming reliable dynamic announcements.

## Visual and interaction contract

- Preserve the existing family selection, semantic variants, sizes and public composition API unless a separately reviewed deprecation is agreed.
- Add a cohesive original System UI theme on existing token foundations; favor panel frames, dimensional separators, stat bars, badges, alerts, dialogs and progress feedback. Emphasize type and spacing over decorative clutter. Retain variant selection in the explorer rather than collapsing all users to one skin.
- All focusable controls remain keyboard-operable with visible focus; keep semantic HTML, accessible labels and overlay focus behavior. Respect reduced-motion settings, zoom/text sizing, and usable small-screen layouts. Contrast claims require measurement.
- User-facing examples should be original and use synthetic content. Package builds must not require network access at runtime for templates or fonts; optional external site assets are explicit and have local fallbacks.
- Browser-only dynamic imports and Tailwind CSS must be validated through an external package consumer, not assumed to work because the Vite demo builds.

## Development and release gates

Follow Nothing UI's architectural shape (adapt tooling to Arise's candidate npm lock) where its actual implementation supports it: a single docs app, composable workspace packages, a goal of npm-lock-based reproducibility for this migration, scoped tests, a generated offline catalog, local package tarball smoke. The canceled install's integrity failures are an unresolved blocker. Do not weaken integrity or lock checks, mutate dependency versions to guess a fix, or blindly retry; resolve the exact evidence first. Do not copy an automatic publish trigger: release credentials, public name/version, distribution licensing and actual publishing are separate decisions.

Use small conventional commits `type(scope): msg` (optional real ticket ID). Each slice has targeted local verification, fresh independent review and an ordinary merge only after its actual acceptance. Keep existing source until tested equivalents replace it. Do not conflate a compiled native helper or registry spec with native runtime support; do not count a generated wrapper as shipping the copied component.

Arise has no baseline root license. The reference aggregate package declares MIT and includes a LICENSE; that is not a license decision for Arise. Preserve notices on any reused material; do not publish a distribution or claim license clearance until the owner confirms the license and third-party/font/asset obligations are reviewed.
