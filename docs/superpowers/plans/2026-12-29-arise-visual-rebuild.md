# Arise UI visual rebuild implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repair detached cut-corner strokes and rework the visual theme families into a consistent, original System-inspired component library.

**Architecture:** Shared geometry/perimeter primitives are independent of semantic component markup, with family-specific visual consumers and a distinct gallery shell. Real browser proof is separate from package/build/source-contract evidence; every logical slice is reviewable independently.

**Tech Stack:** Existing React, Tailwind, CSS, TypeScript, Node fixture tests, locked Vite SDK build and Chrome acceptance.

**Spec:** `docs/superpowers/specs/2026-12-29-arise-visual-rebuild-design.md`

## Global Constraints
- Preserve verified private SDK API, providers, native control semantics, routes and earlier acceptance; do not discard functional implementation.
- Original art and existing icons only; no external franchise asset copies or unreviewed font inclusion in SDK.
- One independent worker per disjoint source area; root integrates exact changes in small conventional draft commits with verified NeerajCodz attribution. Fresh independent review and relevant genuine checks before normal merge.
- Do not circumvent missing dependencies, browser binaries or approval restrictions; use existing ordinary locked CI where needed.
- No public release/deployment or other repo changes.

## Review Focus
- Continuous edges at clipped 45-degree or asymmetric corners; detect missing diagonal and gap at adjoining stroke, not just CSS class presence.
- Small controls with two cuts and narrow widths; clamp to prevent overlap/inverted geometry while keeping content usable.
- Pseudo-element stacking, pointer transparency, focus/disabled/hover and other existing decorative layers; don't introduce hidden labels or lose pointer targets.
- Per-family shape integrity (including curved Pill and non-rectangular siblings); no flattening distinctive geometry or accidental theme alias confusion.
- Packed and gallery actual rendering, mobile 320/768/1440, actual keyboard/form/ARIA regressions and fallback fonts; static observations are not runtime coverage.

### Task 1: Shared geometry foundation
**Files:** `src/ui/styles/clip-paths.css`, geometry-only tests under `scripts/tests/`.
- [ ] Establish failing rendered edge/join controls from existing clipped rectangular stroke.
- [ ] Implement matching reusable silhouette/perimeter, preserve existing named class interface and support explicit widths/color/cut data for consumers.
- [ ] Verify width/cut clamping, asymmetric/short controls, pointer transparency, and visual stroke joins; keep actual-render proof distinct.

### Task 2: Buttons, inputs and shared surface factories
**Files:** existing versioned Button/IconButton/Input/Textarea/NativeSelect implementation, dedicated consumed styles, `src/ui/components/_shared/family-foundations.tsx`; only migrate live proven consumers.
- [ ] Audit raw clip/native-border consumers of each version and their state classes; static RED guard.
- [ ] Adopt perimeter contract on actual elements without losing native type/refs/focus and without activating obsolete global styles. Preserve curved Pill profile.
- [ ] Test actual gallery and packed native button/input, forms, disabled, focus-visible and width variants; verify shared factories preserve API and shape.

### Task 3: Card, panel and gallery chrome
**Files:** `src/ui/styles/cards.css` or dedicated consumed styles, card/surface implementations, `apps/ui/src/router.tsx` and gallery-only controls (exact paths as applicable).
- [ ] Audit clip shapes and original screenshot joins; preserve distinct palette and silhouette.
- [ ] Rebuild matching perimeter/insets, typography and responsive rails/containers. Avoid unsupported screenshot label assumptions.
- [ ] Real Chrome visual witness by component/viewport, preserve existing route hit tests, System composition and ARIA.

### Task 4: Overlay, feedback and remaining families
**Files:** actual versioned Dialog/Sheet/Drawer/Popover/Tooltip/Dropdown/Select/Choice/Toast/Command etc styling implementations and applicable shared consumers.
- [ ] Distinguish actual clipped border from intentional fill-only clipped indicator; audit all versions.
- [ ] Migrate only actual perimeters, retaining focus/portal and keyboard/native behavior. Continue version-by-version for remaining distinct families after initial angular slice.
- [ ] Test interaction, focus and visible joined boundary from real source; don't claim unexercised components.

### Task 5: Independent visual and SDK acceptance
**Files:** existing browser smoke harnesses and scoped standalone geometry witness/tests.
- [ ] Add and prove negative controls for missing/discontinuous edges, wrong fill/inset, false border color and small geometry.
- [ ] Exercise real gallery and private packed consumer via existing locked CI; retain independent baseline browser and CLI/wrapper gates.
- [ ] Document actual audited and verified family/part matrix, unverified or reverted variants, exact tested commit; no public publish.
