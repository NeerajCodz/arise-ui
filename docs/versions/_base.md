# Version Specification Template

Use this template when creating or revising a single version document.

## Required Metadata

| Field | Example |
| --- | --- |
| Version Name | `VERSION 01 - ANGULAR CORNER` |
| Slug | ``angular-corner`` |
| Shape Language | `Octagonal cut corners` |
| Positioning | `High-contrast tactical interface` |

## Suggested Structure

```markdown
# VERSION NN - NAME

> **Codename:** `slug`
> **Shape Language:** concise description

## Philosophy
High-level intent and usage goals.

## Primary Shape
Geometry, border radius, clip-path notes.

## Color Tokens
Key version tokens with CSS examples.

## Typography
Font stack and hierarchy notes.

## Effects and Animation
Default, hover, active, focus, disabled behavior.

## Component Types
Table mapping type -> background/border/text/effects.

## Best Use Cases
Practical scenarios where this version should be preferred.
```

## State Model

```mermaid
stateDiagram-v2
  [*] --> Default
  Default --> Hover: pointer enter
  Hover --> Active: pointer down
  Active --> Hover: pointer up
  Default --> Focus: keyboard focus
  Focus --> Default: blur
  Default --> Disabled: disabled prop
  Disabled --> Default: re-enabled
```

## Consistency Requirements

1. Use the same section names across version files.
2. Keep token names consistent with implementation prefixes when documented.
3. Separate visual intent from implementation detail.
4. Use tables for type comparisons.

