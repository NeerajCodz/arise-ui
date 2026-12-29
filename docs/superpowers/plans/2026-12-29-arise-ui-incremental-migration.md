# Arise UI Incremental Workspace Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Evolve the existing Arise app into a reusable, independently testable design-system workspace with a single docs app, a verified registry and eventual offline distribution.

**Architecture:** Incrementally introduce pure package boundaries first. Move existing UI families behind a stable web API, then migrate the docs app to that API. Build the installer and aggregate distribution only against catalog entries and public exports with actual tests.

**Tech Stack:** npm workspaces with the existing npm lockfile as the candidate locked dependency baseline matching root declarations, Vite, React, TypeScript, Tailwind CSS, Radix UI; retain current dependencies until the owning slice can test their removal.

**Spec:** [Workspace architecture](../specs/2026-12-29-arise-ui-workspace-architecture.md).

## Global constraints

- One docs application under `apps/ui`. Preserve the existing app source and entrypoint; a successful baseline install/build has not been established.
- Retain all 21 existing family directories and existing public handlers/compositions; do not claim every family supports every component.
- Core, tokens and registry must run without a browser. Native must not import web modules. Do not advertise native feature parity without native evidence.
- Use original system-themed visuals, no copied entertainment art, branding or other unlicensed assets. No real data in fixtures.
- No Gemini/API key required for the UI. Do not inspect actual secrets.
- Use the existing npm lock as the candidate foundation baseline matching root declarations; Bun lock was observed stale for two direct dependencies. The attempted npm ci was canceled after integrity failures. Do not weaken integrity or lock checks, adjust pins speculatively, or blindly retry. Resolve the exact cause through independently verified evidence before a new authorized attempt. Reconcile or retire the Bun lock only in a separately reviewed slice after proving the npm install/build; no dependency manager migration by assumption.
- No live publishing, version-triggered release, credentials, or licensing claims in this implementation plan.
- Each task: one small conventional commit or logical commit series, focused tests, fresh independent review. Record actual not-run checks, not invented test passes. Normal merge only; no squash/rebase.

## Review focus

1. Missing family token config (pill) and unrecognized family IDs must be discoverable instead of silently advertised as complete.
2. Existing variants must retain semantic interaction and CSS when loaded through a real package consumer rather than just the app.
3. Keyboard focus, reduced-motion and zoom/mobile layouts must not regress under decorative styling.
4. CLI dry-run and existing-file/path boundaries must never overwrite unrelated project data.
5. A copy-in template or native catalog spec is not equivalent to runnable implementation; expose only tested availability.

## Execution order and task boundaries

Phase 1 is foundation. Tasks 2 and 3 can proceed in parallel after its interface decisions; coordinate root aliases and test scripts with Task 1's owner. Tasks 4 and 5 are sequential integration. Tasks 6 and 7 are later independent release-quality work and do not authorize publication. Every path in the new topology is proposed; if an equivalent path has already landed, use it rather than creating a second implementation.

### Task 1 — Reproducible foundation

**Files:** root `package.json`, npm lock/workspace configuration, `tsconfig.json`, `vite.config.ts`, CI workflow, readable build/test scripts; preserve current root app and all component sources.

**Produces (acceptance target, not current status):** one workspace, explicit package resolution, a passing docs/dev build, and a baseline test command.

- [ ] Record exact installed runtime/toolchain and run the current targeted color test, typecheck and build when the environment permits. The baseline may contain failures; record them, do not fix unrelated components here.
- [ ] Introduce the workspace with private internal manifests and package aliases. Preserve original app exports, compile behavior and all family files.
- [ ] Once the integrity blocker is resolved without weakening checks, validate `npm ci` and targeted test/typecheck/build using the selected Node/npm toolchain. Keep the npm lock; don't delete or regenerate the stale Bun lock in this slice. Avoid copying dependencies or release automation from Nothing blindly.
- [ ] Separately inspect/remediate stale AI Studio key injection, README and unused dependency only when source usage is checked. The docs app should build without a Gemini key. Do not reveal any key.
- [ ] Commit the foundation slice (`build(workspace): establish reproducible Arise workspace`) after actual verification and review. No publish or release workflow.

### Task 2 — Canonical tokens and pure core

**Files:** `packages/core/src/index.ts` (pure modules; start from `src/ui/core/color-token-resolver.ts`), `packages/tokens/src/{index.ts,families.ts,themes.ts}`, token test files; existing `src/ui/core/version-token-loader.ts`, `src/ui/config/` and adapter imports only as needed. Keep the original config values as source data and verify any migration.

**Produces:** a framework-free color API that retains `resolveColorToken(value?: string): string | undefined`, `normalizeColorValue<T>(value: T): T`; a canonical 21-family catalog with explicit availability, semantic colors and deterministic token exports. Existing UI consumes compatibility exports while source moves.

- [ ] Write tests covering all 21 distinct family IDs, unknown/fallback behavior, known config truth, pill missing data, honey-comb and raised identity. Assert catalog does not declare absent configuration as complete. Preserve current token resolution behavior for valid inputs and CSS fallback.
- [ ] Extract pure core/metadata and derive deterministic token CSS/JSON without React/DOM or hidden runtime dependencies. Remove duplicated hard-coded family lists only after tests prove the authoritative catalog. Don't invent pill values to hide the current gap; reconcile actual existing family styling with a separately reviewed test.
- [ ] Run focused pure tests and existing color-rendering test; compare old/new CSS token output for covered families. No new theme visuals in this slice.
- [ ] Commit (`feat(tokens): establish canonical family and token contracts`) after independent review.

### Task 3 — Typed registry and original style foundations

**Files:** `packages/registry/src/{types.ts,catalog.ts,validate.ts,index.ts}`, registry tests; separate optional original theme token/style files and tests under tokens/UI, never co-edit Task 2's canonical metadata without coordination.

**Produces:** `CatalogEntry` with stable slug/title/category, actual source path, family support, platform availability and maturity; `validateCatalogConsistency(): { valid: boolean; errors: string[] }`. No render import.

- [ ] Add fixture tests: unique slugs, actual existing family/component paths, truthful default-only exports, invalid or missing source, unsupported native entries, deterministic ordering. Catalog represents current actual sources, not a promised component count.
- [ ] Populate from verified Arise source families/handlers/exports and current showcase routes; keep metadata independent of Vite/browser. Explicitly mark missing/not-tested rows. Do not create synthetic placeholders to look complete.
- [ ] In a separate logical change, establish the original System UI semantic theme (dark backgrounds, angular border/glow, readable type, focus/motion tokens); keep styles layered so the skin does not remove keyboard affordances. Use original colors/geometry, synthetic examples and local/system font fallback.
- [ ] Test registry consistency/pure output and skin's focused interaction/contrast cases when actual environment is ready. No blanket accessibility or native claim.
- [ ] Commit registry (`feat(registry): catalog verified Arise component families`) and skin separately when reviewed.

### Task 4 — Web package extraction

**Files:** `packages/ui/src/` migrates the existing `src/ui/` coherent tree, including `components`, handlers, typed core, providers, hooks and styles; update package entrypoints, local utility imports and legacy compatibility exports. Coordinate with Tasks 2–3.

**Consumes:** framework-free color/token/catalog contracts. **Produces:** web public component and provider entrypoints, CSS and deterministic family dispatch. Keep React/Radix dependencies for current semantics.

- [ ] Pin a migration comparison test for exported component/provider names, the 21 family directories, representative button/card/input/dialog semantics and style output. Preserve the old app during the comparison.
- [ ] Move only coherent modules in slices; remove app-private aliases from package internals. Replace or adapt Vite-only dynamic imports with an explicit bundle-compatible map, keeping documented fallback behavior and distinguishing missing modules from runtime failures. Don't assume every handler exists for every family.
- [ ] Test each representative component through the package's public entrypoint (focus, labels, disabled state, overlays, CSS tokens, reduced motion). Verify a consuming build exercises real lazy/representative family loading and not silent fallback only.
- [ ] Run baseline color test, scoped UI tests, typecheck/build when available; verify family and exports inventory before removing compatibility shims.
- [ ] Commit in small reviewed chunks (`refactor(ui): migrate shared controls to the web package`, etc.).

### Task 5 — Single docs explorer

**Files:** `apps/ui/src/` (app, layout, navigation, demos), existing `src/App.tsx`, `src/router.tsx`, `src/pages/showcases/` transitions, app route tests. Read public registry/UI entrypoints.

**Produces:** one docs app with overview, component explorer, search, family and semantic variant playgrounds, code examples and explicit maturity.

- [ ] Test route/slug handling (unknown slug and missing family not a crash), search/category rendering, URL/history navigation and mobile sidebar. Existing showcases remain reachable until replaced.
- [ ] Migrate the explorer around verified registry items; render example source corresponding to actual supported APIs. Include original System UI panels/status/notification examples, not copied screens.
- [ ] Exercise keyboard/focus, small-screen/zoom and reduced-motion scenarios; label untested platforms/elements. Build actual docs site and spot-check preview if available.
- [ ] Commit (`feat(docs): build the unified Arise component explorer`) after independent review. Retire old demo paths only after equivalents pass.

### Task 6 — Offline CLI and native separation

**Files:** `packages/cli/src/{index.ts,runner.ts}`, CLI tests, generated template module/scripting, `packages/ui-native/src/` and its tests in a separate lane, native catalog metadata. Depends on stable UI and registry. Native tasks consume pure core/tokens and never web UI.

- [ ] Define CLI parse and plan interfaces that return intended paths, writes/skips and actionable errors. Tests assert dry-run writes nothing, existing files skip by default, unknown slug fails, traversal and out-of-root targets are rejected, explicit overwrite touches only chosen safe targets. Test path/symlink ambiguity before actual writes.
- [ ] Implement offline `init/add/list/doctor` using verified templates. A copied component must be actual buildable source with required dependency hints; a wrapper or missing source must be honestly cataloged. No network required for template lookup.
- [ ] Create isolated native primitives only with tested tokens/geometry contracts and documented platform availability; no DOM dependencies. Keep specs and verified runnable native components separate.
- [ ] Run pure CLI, fixture-project and supported native checks; label hardware/runtime Not run if absent. Commit CLI and native slices separately after review.

### Task 7 — Aggregate distribution and local package smoke

**Files:** private aggregate package manifest (public name to be decided for release), build script, generated declarations and CSS, offline template module, package tests, version/changelog sync and CI pack check.

- [ ] Test generated package export targets, genuine type declarations, CSS and CLI entrypoint; package metadata and dependencies must match actual exports. Use a scratch fixture for an external consumer, not app internals.
- [ ] Build aggregate from public package entrypoints, pack locally, smoke install/import/CLI from the local tarball. Validate real templates and representative family rendering. Keep build deterministic, no auto-upload to npm.
- [ ] Review license/NOTICE and asset provenance plus public package/version decision before any external distribution. Set versions deliberately; staging a build does not create a published release.
- [ ] Commit (`build(package): assemble and smoke-test the local Arise package`) after relevant local pass and fresh review. Publication remains separately authorized.
