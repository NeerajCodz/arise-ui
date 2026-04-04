# Version Specifications

This folder contains per-version visual specifications and two base authoring documents.

## Base Documents

| File | Purpose |
| --- | --- |
| [`_base.md`](_base.md) | Specification template for a single version |
| [`_base-2.md`](_base-2.md) | Quality checklist for reviewing version specs |

## Version Index

| Version | Category | Spec |
| --- | --- | --- |
| `angular-corner` | Geometric / tactical | [`angular-corner.md`](angular-corner.md) |
| `border` | Geometric / minimal | [`border.md`](border.md) |
| `circuit-board` | Technical / traced | [`circuit-board.md`](circuit-board.md) |
| `compact` | Density-focused | [`compact.md`](compact.md) |
| `data-panel` | Instrument panel | [`data-panel.md`](data-panel.md) |
| `default` | Neutral baseline | [`default.md`](default.md) |
| `energy-shield` | Luminous | [`energy-shield.md`](energy-shield.md) |
| `ghost` | Subtle / transparent | [`ghost.md`](ghost.md) |
| `glass-morphism` | Frosted | [`glass-morphism.md`](glass-morphism.md) |
| `holo-frame` | Holographic frame | [`holo-frame.md`](holo-frame.md) |
| `honey-comb` | Organic / hex | [`honey-comb.md`](honey-comb.md) |
| `large` | Spacious | [`large.md`](large.md) |
| `matrix-grid` | Grid-based digital | [`matrix-grid.md`](matrix-grid.md) |
| `neon` | High-contrast neon | [`neon.md`](neon.md) |
| `padding` | Spacious padding | [`padding.md`](padding.md) |
| `quantum-gate` | Sci-fi geometry | [`quantum-gate.md`](quantum-gate.md) |
| `raised` | Elevated depth | [`raised.md`](raised.md) |
| `tactical-hud` | HUD / military | [`tactical-hud.md`](tactical-hud.md) |
| `tech-panel` | Instrumented panel | [`tech-panel.md`](tech-panel.md) |
| `terminal-window` | Retro terminal | [`terminal-window.md`](terminal-window.md) |

## Document Flow

```mermaid
flowchart LR
  A[_base.md] --> C[Version spec files]
  B[_base-2.md] --> C
  C --> D[Implementation and review]
```

## Authoring Notes

1. Keep slugs aligned with implementation directories where possible.
2. Use tables for token and type mappings.
3. Keep behavior descriptions tied to observable UI states.
4. Avoid introducing new naming conventions without updating shared docs.

