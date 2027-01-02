<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Arise UI

Arise UI is a work-in-progress React interface library and Vite showcase. The System UI composition brings together angular panels, status, objectives and notifications.

## Run the showcase

Use Node.js 24 and npm. This checkout uses `package-lock.json` for the locked dependency install. No API keys or `.env` file are required.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Only start the dev server after installation succeeds. If npm reports an integrity error, stop rather than changing the lockfile or bypassing the check.

Open [the gallery](http://localhost:3000/ui) or [System UI](http://localhost:3000/ui/system). The existing `dev` script listens on all interfaces on port 3000, so use it on a trusted network.

To preview the production build over loopback, use the same route exercised by the browser check:

```sh
npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [System UI at port 4173](http://127.0.0.1:4173/ui/system).

### Vercel UI SDK in Arise

In the running gallery, search for `Vercel` to find ten existing showcase
routes for eleven labs; Input contains two labs. Search for a lab's name to find its route.
While its server is running, you can also open the [filtered local gallery](http://localhost:3000/ui?q=Vercel)
or the [filtered production preview](http://127.0.0.1:4173/ui?q=Vercel).
The examples use the unstyled Vercel UI SDK React primitives
(`@ui-sdk/react` and its required `@ui-sdk/core` peer, both locked at
`0.1.0-beta.26`) with Arise's own visual treatment. This is not AI SDK UI or
a model/provider integration.

| Gallery | Lab (local dev server) | Arise source export / gallery primitive |
| --- | --- | --- |
| Button Group | [Operations Toolbar](http://localhost:3000/ui/button-group#op-toolbar-lab) | `Toolbar` |
| Toggle Group | [Field Controls Lab](http://localhost:3000/ui/toggle-group#field-controls-lab) | `SegmentedControl` |
| Input | [Resource Quantity Lab](http://localhost:3000/ui/input#number-input-resource-lab) | `NumberInput` |
| Input | [Local Manifest Picker](http://localhost:3000/ui/input#file-input-resource-lab) | `FileInput` |
| Slider | [Resonance Range Lab](http://localhost:3000/ui/slider#resonance-range-lab) | `Slider` (gallery-only Vercel range; distinct from the Arise Slider export) |
| Select | [Signal Channel Lab](http://localhost:3000/ui/select#signal-channel-lab) | Vercel `Combobox` (gallery-only; not re-exported) |
| Tabs | [Relay Channels Lab](http://localhost:3000/ui/tabs#relay-channels-lab) | `Tabs` (gallery-only Vercel tabs; distinct from the Arise Tabs export) |
| Pagination | [Archive Index Lab](http://localhost:3000/ui/pagination#archive-index-lab) | `Pagination` (gallery-only Vercel pagination; distinct from the Arise Pagination export) |
| Navigation Menu | [Dossier Tree Lab](http://localhost:3000/ui/navigation-menu#dossier-tree-lab) | `Tree` (gallery-only; not an Arise SDK export) |
| Scroll Area | [Dossier Split View Lab](http://localhost:3000/ui/scroll-area#dossier-split-view-lab) | `Resizable` (gallery-only; no Arise SDK export) |
| Progress | [Resource Meter Lab](http://localhost:3000/ui/progress#meter-resource-lab) | `Meter` |

These links are for the running local checkout; on the production preview,
use the same paths on port 4173. If the page has not scrolled to a
fragment, scroll to the named lab heading (Toggle Group also has a **Jump to
Vercel UI SDK Field Controls** link). System UI has a separate readiness
example using Meter.

The five default-only source exports target the unpublished
`@arise-ui/sdk-preview`; rely on a private artifact only after its full
isolated consumer and browser verification passes. This does not establish a
published package or general SDK component/family parity. The Dossier Tree Lab
is a gallery-only composition, not a private SDK `Tree` export. The Resonance
Range Lab likewise uses the Vercel Slider only in the gallery; it does not
replace or extend the separate Arise Slider. Signal Channel Lab keeps the
existing themed Select previews intact and records only the selected local
channel ID, never the editable search query. The Relay Channels Lab uses the
Vercel Tabs only in the gallery, with manual activation and native indicator
geometry; it does not replace or extend the separate Arise Tabs. The Archive
Index Lab uses native Vercel button pagination for nine local records only;
it does not replace the existing Arise anchor-based Pagination or navigate
away from the gallery. Dossier Split View uses native Vercel Resizable for
local bounded pane sizing, keyboard and drag; it leaves the existing themed
Scroll Area and legacy Resizable sources untouched and does not save layouts.

### Resource measurements

Arise's distinct default-only `Meter` compound (`Meter.Label`, `Meter.Value`,
`Meter.Track`, `Meter.Indicator`, also available as named parts) uses the
same locked Vercel UI SDK to display a finite reading rather than task
completion. Give it a visible label or accessible name and a finite value
inside its increasing range; invalid readings throw rather than clamp into
a different accessible value. The root and track/indicator use DIV refs;
label/value use SPAN refs. This remains a source export for the private
preview, not a public release or a version-family claim.

### Local file selection

The default-only `FileInput` uses the locked Vercel UI SDK. Compose `FileInput.Trigger`,
`FileInput.List`, `FileInput.Item`, and `FileInput.Remove`. The single real
file control is owned by the browser; set `name` (and an optional detached
`form` id) on the root. The named field contributes a native `File` to
`FormData` when selected; `required` uses browser validity, and native reset
clears the selection without a cancelable proposal. `accept` and the integer
byte limits apply to new choices, not previously accepted files.
`onValueChange` can veto a manual choice or removal, and `onReject` reports a
failed choice after native state is restored. Give the trigger a useful
label. The component never reads file contents, handles page drops or paste,
or uploads; the gallery shows only locally selected metadata. This is a
default-only source export in the unpublished SDK preview.

## Verified private web SDK

The showcase uses the `@arise-ui/ui` source alias. Separately, the unpublished
`@arise-ui/sdk-preview` was built, packed, installed, typechecked, and exercised
in Chromium outside this checkout. See the [passing CI job](https://github.com/NeerajCodz/arise-ui/actions/runs/52657049851/job/162955926935),
[exact staging workflow](https://github.com/NeerajCodz/arise-ui/blob/b073639b8f5b9613f6f26edab187616fb1e57ef9/.github/workflows/ci.yml#L150-L247),
and [consumer fixture guide](scripts/fixtures/sdk-consumer/README.md). The
workflow builds the tarball in its runner; this run does not provide a
downloadable artifact or a public npm install.

The isolated consumer uses a separately verified lock and explicitly imports
`@arise-ui/sdk-preview/styles.css`. This is a web preview for apps that own the
document, not a scoped embed: the stylesheet and providers affect document-wide
styles and theme preferences.

### Optional SystemPanel wrapper

Use the installed private `arise-ui-preview` CLI only in a canonical, stable,
exclusively owner-controlled Linux project, not a shared or concurrently changed
tree. The project's `package.json` must have `"private": true` and declare
`"@arise-ui/sdk-preview": "file:./arise-ui-sdk-preview-0.0.0.tgz"` in
`dependencies`. Keep that reviewed archive at the project root and install it
under the verified consumer lock before running the wrapper command.

The CLI is [staged and verified separately](https://github.com/NeerajCodz/arise-ui/blob/b073639b8f5b9613f6f26edab187616fb1e57ef9/.github/workflows/ci.yml#L290-L425).
Set `ARISE_PREVIEW_BIN` to the absolute path of that installed
`arise-ui-preview` executable. From the SDK project's root, dry-run the single
SystemPanel re-export:

```sh
"$ARISE_PREVIEW_BIN" generate-wrapper system-panel --project . --target src/components/SystemPanel.tsx --acknowledge-stable-project
```

Create the target's parent directory first; it must be inside the same project,
not a symlink or nested package. Add `--write` to create the file; an existing
target is refused. This re-exports the installed SDK. It does not copy component
source or install packages. It checks local SDK identity only, not provenance
or build compatibility, and is not designed for hostile concurrent changes.
The [generated-wrapper fixture](scripts/fixtures/sdk-consumer/README.md#separate-generated-wrapper-fixture)
builds and tests this case separately.

## Registry source inspection

Inspect the starter registry from the repository root with Node.js 24, without starting the app:

```sh
node packages/cli/src/cli.ts list
node packages/cli/src/cli.ts doctor
node packages/cli/src/cli.ts plan button --target src/components/button.tsx --version angular-corner
```

`doctor` checks registry metadata, not a consumer install or production build.

`plan` is always dry-run. It reports the cataloged source, optional exact source
family, public exports and hypothetical relative `.tsx` destination. It neither
copies components nor establishes a buildable template or runtime dependency
closure. Target validation is lexical only; there is no filesystem resolution,
existing-file or symlink assessment, and zero writes even if the destination
exists. Use exact catalog slugs and portable slash-separated names. Only web
source inspection is supported; compositions have no version dispatch. There
is no implemented `init`, `add` or overwrite command.

### Pagination links

Use ordinary `href` values on `Pagination.Link`, `Pagination.Previous` and `Pagination.Next`.
A React Router provider is not needed for these web controls. The eight families
that previously used Router Link still delegate local navigation to it when a
Router is present. Absolute URLs, protocol-relative URLs, fragments and empty
public hrefs remain native anchors in both contexts. The other families retain
their existing native-anchor behavior.

Direct imports from those eight family implementations also retain their legacy
React Router `to` option (which takes precedence over `href`). Without a Router,
a string target is used as a native href; object pathname/search/hash values are
combined as an actual relative document link, without inventing a pathname or
Router basename. Router-only options such as history state and replacement are
not available without a Router. This is a navigation contract, not a native
platform or standalone publishing claim.

### Clock family selection

The public AnalogClock and DigitalClock accept the shared Version API. Their
canonical named-source family inventory is exposed as CLOCK_SOURCE_VERSIONS.
The legacy clock-only version strings minimal and technical still compile and
select the default family: they have no source directories and are not separate
visual families. A canonical explicit version takes priority over the inherited
VersionProvider. This is named-source availability only, not proof that all
families render, keep time, or share identical props; arbitrary custom version
strings retain the generic loader's missing-component behavior.

### Aspect ratio family selection

AspectRatio uses the shared Version API and exposes ASPECT_RATIO_SOURCE_VERSIONS
for its canonical named-source families. The former five selector names are
already canonical, so no aliases or fallback mappings are needed. The old
five-family descriptive config is not a complete availability list. Custom
version strings retain the generic loader's existing missing-component behavior.
This source inventory does not certify rendering or consistent geometry in all
families.

### DataTable columns and families

DataTable accepts canonical Version names. DATA_TABLE_SOURCE_VERSIONS lists
the named-source families; getDataTableColumnSchema identifies their current
native column contract. Default, border and circuit-board consume simple
DataTableSimpleColumn definitions; the other 18 families consume TanStack
DataTableTanStackColumn definitions. For basic display-only columns across the
families, use DataTableDisplayColumn (id, accessorKey and string header).

Existing native column arrays are passed through without changing their cell
callbacks. The legacy key/header/render(value, row) array remains accepted and
an unambiguous legacy-only array is adapted to the selected known family's
schema. Only plain own key/header/render/width/align data properties with
nonblank unique keys are adapted; unknown, inherited, getter, symbol or mixed
definitions preserve their original native array. Legacy width and align are
retained only in the simple-family column shape; no TanStack equivalent is
invented or promised.
The nine old version names (data-grid, holo-display, circuit-matrix,
tactical-readout, terminal-log, quantum-table, energy-panel, matrix-feed and
neon-grid) have no source folder and select default. Unknown custom names retain
the generic loader's behavior.

Simple and TanStack custom cells have different argument shapes; callers must
choose the native column schema for advanced use, not assume interchangeable
callbacks, ref behavior or feature parity. This is an additive source contract,
not proof of rendering all families.

## Verification

```sh
npm run test:sdk-boundary
npm run lint
npm run test:ui-colors
npm run build
```

The SDK boundary test runs with Node.js only. Type checks, rendering tests and builds require a successful dependency install.

See the [workspace architecture](docs/superpowers/specs/2026-12-29-arise-ui-workspace-architecture.md) for the migration plan and release gates. The [prior setup summary](SETUP_SUMMARY.md) is archived for context.

[Original AI Studio prototype](https://ai.studio/apps/da174c63-cb5d-4b0e-b6a8-2665a253e32e)
