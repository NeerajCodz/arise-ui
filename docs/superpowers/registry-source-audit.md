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

## Typography: partial named-family contract

The public `Typography` root exposes 14 named parts. Border, circuit-board and
default contain 12 named parts each, padding contains 11 and honey-comb 6.
The other 16 canonical families have no matching named source exports under
the exact part-dispatch conventions. No family implements all 14; no family
has named Callout or CodeBlock. A generic Typography source or intrinsic
fallback is not a named-part source witness.

The catalog records this as `partial-family-handler`, with all 21 families
explicitly represented under `sourceParts.byVersion` (including empty lists)
and complete `sourceVersions: []`, not a full versioned control. Tests compare
the frozen part metadata to the public pure inventory and actual family
named exports. The offline registry/CLI do not import the UI handler.
The linked `/ui/typography` gallery imports the same public root, but is not a
runtime receipt. CLI list reports 5 named-part families, 16 without and 14
named contract parts; `plan typography --target components/typography.tsx`
lists each family's exact source parts and reports zero writes.
All explicit `--version` plans refuse because there are no complete named
families. Verified versions remain empty, native unimplemented; semantic
fallback rendering, styling and ref parity are not claimed by this metadata.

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

Pagination is cataloged with its existing typed compound root and six named
targets in all 21 canonical families. The previously reviewed navigation
contract retains ordinary hrefs; Router-aware families use native anchors
outside a Router, while the other families retain native navigation. This is
source inventory, not a claim of identical runtime behavior in all families.
ToggleGroup,
Menubar and NavigationMenu are now cataloged as default-only compound roots
assembled from default components in the barrel; their alternate versioned
handlers are not the same public contract.
NavigationMenu's handler named targets are additionally incomplete in 13 source
families. No full family parity is inferred from the handler folders.

Next type fixes should take separate test-first slices: align public version
types to actual canonical dispatch, remove outdated showcase maps, compare
public SDK imports with family prop requirements, and exercise rendering and
interaction before changing verification status. No new native claims.


## Public default sources without routed showcases

Chart (public namespace of six member exports), NativeSelect (public native
select root, native children), Resizable (panel group/panel/handle), and Toast
(root/action/close/description/provider/title/viewport, distinct from Sonner)
are fixed default source entries. They intentionally omit showcase metadata:
there is no corresponding route in the gallery. The private source inventory
does not claim copy-in readiness, alternate family availability, rendered
behavior or native-platform verification.
