# Registry source audit: public family contract gaps

Scope: source inventory audit against Arise UI base 586b115 and the pending
26-entry catalog. This is not runtime certification or a release gate result.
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

## Deferred: incompatible or incomplete typed family contracts

| Control | Source evidence and blocker |
| --- | --- |
| AnalogClock / DigitalClock | Both handlers intersect BaseUIProps with the old literal version union default, minimal, technical; the canonical source families only include default from this union. The other 20 named family files exist, but the showcase maps canonical names to these three literals, including minimal/technical which have no family directories. |
| AspectRatio | AspectRatioVersion restricts the public handler to angular-corner, holo-frame, data-panel, circuit-board, neon, while named targets exist in all 21 families. Its showcase maps different canonical families to the same five names. |
| DataTable | The public handler uses TableProps, including TableVersion (angular-corner plus nine obsolete aliases), and TableColumn's key/render fields. The family DataTable modules' DataTableBaseProps consume id/accessorKey/cell column fields. The showcase uses the old version mapping and columns cast to any. Named dispatch files alone cannot establish a usable typed contract. |
| Sonner | SonnerVersion mixes canonical names and legacy names without matching family directories; its handler passes version into lazy loading and separately resolves an older version config. Audit and reconcile the actual public version/toaster behavior before claiming coverage. |
| Typography | Custom named-part dispatch is intentionally partial, not a normal complete named-handler family inventory. The public getTypographySourceParts reports source-supported parts only. No family has all 14 named parts. |

Observed paths: src/ui/types/components/data-display.ts (TableVersion,
TableColumn, TableProps, AspectRatioVersion, AnalogClockProps and
DigitalClockProps); corresponding src/ui/handlers/*.tsx and
src/pages/showcases/data-display/*Showcase.tsx; src/ui/types/components/sonner.ts
and src/ui/handlers/sonner.tsx; src/ui/handlers/typography-parts.ts.

## Remaining routed controls

Pagination has complete named targets but is outside this slice; preserve the
separately reviewed navigation contract. Public Tooltip is already cataloged
as default-only. The public barrel exposes Toggle, Textarea, Switch, Slider,
Command, HoverCard and ContextMenu directly from default source; ToggleGroup,
Menubar and NavigationMenu are assembled from default components in the
barrel. Their versioned showcase handlers are not the same public export
contract. Do not infer all 21 versions from handler folders. NavigationMenu's
handler named targets are additionally incomplete in 13 source families.

Next type fixes should take separate test-first slices: align public version
types to actual canonical dispatch, remove outdated showcase maps, compare
public SDK imports with family prop requirements, and exercise rendering and
interaction before changing verification status. No new native claims.
