# Registry source audit: public family contract gaps

Scope: initial source inventory audit against Arise UI base 586b115 and the then-pending
26-entry catalog; subsequent source resolutions are listed below. This is not runtime certification or a release gate result.
A name in 21 source folders alone does not prove that the typed public handler
can select those 21 families or that the showcase demonstrates them.

## Cataloged in this slice

Carousel, Drawer, Dropdown Menu, Popover, Scroll Area and Sheet all use the
canonical BaseUIProps Version contract (SheetVersion aliases Version). Each
named lazy dispatch target exists in all 21 family files. The matching
showcases exist and import the cataloged handler. Only public barrel names are
listed: compound member APIs remain on their public root. ScrollArea also
exposes ScrollBar, but that alias uses a shared Radix primitive rather than a
separate versioned dispatch. Verified versions and native support remain empty
and unimplemented respectively.

## Resolved at source level after canonical selector fixes

Analog Clock, Digital Clock and Aspect Ratio now accept the canonical public
`Version` selector. All 21 corresponding family files contain their named
lazy-dispatch target and the linked Data Display showcases pass the canonical
source family lists directly. For the clocks, `minimal` and `technical` are
legacy aliases that resolve to `default`, not extra source families. Aspect
Ratio's historical five-family descriptive metadata is not the public version
selector or source inventory. Only the three public component roots enter the
catalog; source inventory helpers and handler-local types are not extra
components. This establishes source presence only, not timekeeping, visual,
ref-forwarding or interaction parity, or any verified web/native status.

DataTable and Sonner now have canonical named-source selectors and explicit galleries. DataTable uses simple column contracts in default, border and circuit-board and TanStack column contracts in the other 18 families; native callback and ref parity are not implied. Sonner exposes a selected host with source-preserved family options; historical names without a folder are not source versions. Neither entry certifies rendered behavior or native support.

## Deferred: incompatible or incomplete typed family contracts

| Control | Source evidence and blocker |
| --- | --- |
| Typography | Custom named-part dispatch is intentionally partial, not a normal complete named-handler family inventory. The public getTypographySourceParts reports source-supported parts only. No family has all 14 named parts. |

Observed paths: src/ui/types/components/data-display.ts (TableVersion,
TableColumn, TableProps); corresponding src/ui/handlers/*.tsx and
src/pages/showcases/data-display/*Showcase.tsx; src/ui/types/components/sonner.ts
and src/ui/handlers/sonner.tsx; src/ui/handlers/typography-parts.ts.

## Public default-only entries

Toggle, Textarea, Switch, Slider and HoverCard join Tooltip as public
default-only entries. Each source record points at its actual default barrel
module; the associated showcases import alternate versioned handlers, not
those SDK exports. HoverCard lists its public root, content and trigger, not
its private Arrow. Source availability is default-only and verifiedVersions
remains empty.

Command and ContextMenu now expose their existing default named child APIs and
are cataloged as default-only. CommandDialog remains outside the public barrel
pending a separately reviewed accessible dialog contract. Their showcases still
import alternate versioned handlers; neither catalog entry asserts alternate
family availability or verified runtime/native behavior.

## Remaining routed controls

Pagination has complete named targets but is outside this slice; preserve the
separately reviewed navigation contract. ToggleGroup,
Menubar and NavigationMenu are now cataloged as default-only compound roots
assembled from default components in the barrel; their alternate versioned
handlers are not the same public contract.
NavigationMenu's handler named targets are additionally incomplete in 13 source
families. No full family parity is inferred from the handler folders.

Next type fixes should take separate test-first slices: align public version
types to actual canonical dispatch, remove outdated showcase maps, compare
public SDK imports with family prop requirements, and exercise rendering and
interaction before changing verification status. No new native claims.
