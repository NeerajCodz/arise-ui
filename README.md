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

## Private SDK and registry

`@arise-ui/ui` is an in-repo source entry configured by the TypeScript and Vite aliases. The System UI showcase uses that entry. It is not a published package.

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
