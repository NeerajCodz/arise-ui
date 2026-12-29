# Arise UI visual rebuild — continuous angular silhouettes

## Intent
The owner supplied a screenshot of the angular chrome with discontinuous, loose-looking corner cuts and asked for a visual rework across themes and components. Arise should feel like an original holographic system UI: decisive cut geometry, joined strokes, restrained luminous edges, clean surfaces, readable type, and consistent interaction states. The current privately verified SDK and CLI are the functional baseline, not disposable assets.

## Goals and boundaries
- Correct the structural reason clipped rectangular borders lose their diagonal joins, then migrate every actual consumer of cut geometry. The perimeter must follow the same silhouette as the fill and visibly join all intended edges.
- Review every currently supported version family and the existing component catalog. Rebuild each family's visual language intentionally (Pill remains curved, for example), rather than applying an indistinguishable angular style everywhere. Keep color, shape, spacing, typography, interaction and hierarchy coherent.
- Preserve SDK exports, choice/form/keyboard semantics, focus visibility, native accessibility, existing component props, routing, theme provider and verified packaging/CLI behavior. Preserve user-provided and repository-owned original artwork; do not reproduce external franchise media or obtain unreviewed assets or credentials.
- Prioritize the reported corner defect in a provable first slice; follow with family/component-specific review and improvements. Do not assert complete all-family coverage until actual source and browser acceptance exercise the applicable matrix.
- No public release/deployment, no edits to external references, no direct native/provider operations or denied-install retry. Ordinary authorized PR checks perform locked builds and browser acceptance.

## Approach
A clipped CSS rectangle cannot yield a continuous diagonal line; hotfixing individual `border` classes would preserve the defect. Prefer a reusable geometry-only perimeter with clamped size/width and independent fill/focus treatment; preserve each actual silhouette. Integrate that layer into versioned shared factories and direct component consumers in separate logical slices. For shapes with fundamentally different topology, use the matching perimeter rather than forcing an inaccurate generic polygon. Keep design tokens/SDK boundaries and existing semantic markup intact. A destructive rewrite of the functional SDK would discard already verified behavior and increase regressions, so the rebuild is of the visual layer and component variants, tested from scratch against each actual geometry/state.

## Acceptance
- On actual rendered angular header/navigation, button/input, card/container and overlay/control specimens, sample the intended horizontal, vertical and diagonal joins: no missing diagonal or detached segment, no fill leak in the cut or outline obscuring content. Include thin/thicker strokes, small control and wide container, narrow/medium/wide viewports, hover/focus-visible/disabled, reduced motion and alpha/glow contrast when relevant.
- Cover existing gallery and independently built packed SDK artifacts. State whether fonts are app-provided or SDK fallback; do not assume loaded custom glyphs, nor add unreviewed font binaries.
- Keep existing package/API/ARIA/keyboard/form/browser tests green; separate static or mocked evidence from actual Chrome. Retain exact root/tree and test provenance, report family-specific not-run/unsupported items, never advertise broader coverage from a sample.
