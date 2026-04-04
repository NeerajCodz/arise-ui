# Documentation Index

This folder contains the technical reference for the UI platform.

## Document Map

| File | Scope |
| --- | --- |
| [`_base.md`](_base.md) | Base component contract and render pipeline |
| [`variants.md`](variants.md) | Variant semantics and token model |
| [`versions.md`](versions.md) | Version registries and compatibility matrix |
| [`versions/README.md`](versions/README.md) | Per-version spec index |
| [`versions/_base.md`](versions/_base.md) | Version specification template |
| [`versions/_base-2.md`](versions/_base-2.md) | Version review checklist |

## Relationship Graph

```mermaid
flowchart TD
  A[README.md] --> B[docs/README.md]
  B --> C[docs/_base.md]
  B --> D[docs/variants.md]
  B --> E[docs/versions.md]
  E --> F[docs/versions/README.md]
  F --> G[docs/versions/*.md]
```

## Reading Order

1. Start with [`../README.md`](../README.md) for project orientation.
2. Read [`_base.md`](_base.md) for architecture and core contracts.
3. Use [`variants.md`](variants.md) and [`versions.md`](versions.md) when building or debugging styling behavior.
4. Use [`versions/README.md`](versions/README.md) and per-version docs for visual system details.

