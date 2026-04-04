# Version Specification Review Checklist

Use this checklist to validate a version document before publishing updates.

## Completeness Checklist

| Area | Requirement |
| --- | --- |
| Metadata | Version name, slug, and shape language are present |
| Philosophy | Communicates when and why this version should be used |
| Geometry | Defines border radius, clip paths, and silhouette |
| Tokens | Includes a CSS token block or equivalent mapping |
| Typography | States font stack and hierarchy behavior |
| States | Covers default, hover, active, focus, disabled |
| Type Matrix | Includes table for `default`, `solid`, `outline`, `ghost`, `inverse`, `contrast`, `soft` |
| Use cases | Lists practical scenarios and constraints |

## Cross-Registry Validation

```mermaid
flowchart TD
  A[New or updated version spec] --> B{Component folder exists}
  B -->|No| C[Add src/ui/components/<version>/]
  B -->|Yes| D{Token config exists}
  D -->|No| E[Add src/ui/config/components/<version>.json]
  D -->|Yes| F{Showcase list needs update}
  F -->|Yes| G[Update VersionGrid and selectors]
  F -->|No| H[Done]
  C --> D
  E --> F
  G --> H
```

## Language and Formatting Rules

1. Use plain technical language.
2. Use markdown tables for mappings and comparisons.
3. Keep examples executable or directly translatable into code.
4. Keep naming aligned with repository slugs and file paths.
5. Avoid decorative symbols and non-technical filler.

## Reviewer Sign-Off

| Check | Status |
| --- | --- |
| Technical accuracy |  |
| Naming consistency |  |
| Registry consistency |  |
| Style consistency |  |
| Ready to merge |  |

