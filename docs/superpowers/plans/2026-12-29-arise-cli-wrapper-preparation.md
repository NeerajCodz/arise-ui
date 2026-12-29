# Preparatory SDK-backed wrapper parser

The pure request/content parser is now reached only through the executable's
narrow wrapper dispatch. This is a source candidate: installed wrapper
behavior with a real SDK remains unverified.

Executable syntax:

```text
arise-ui-preview generate-wrapper system-panel --project <relative-project-or-.> --target <project-relative-file.tsx> --acknowledge-stable-project [--dry-run|--write]
```

The executable requires exactly one standalone acknowledgment of exclusive, stable project custody; it does not establish safety against hostile concurrent ancestor changes. Both paths must be explicit, use portable slash-separated ASCII path segments,
and remain exactly as supplied. Absolute paths, traversal, hidden/directive
segments, Windows device names, dependency directories, unsupported flags,
other slugs and conflicting or duplicate options are refused. `--write` records
write intent only; default and explicit dry-run return the same content.
Both return empty performed writes, lexical-only path assessment and unchecked
package status. There is no path resolution, filesystem access, dependency
installation or source copying in the parser.

The content is only two explanatory comments and one public re-export of
`SystemPanel` and its type from `@arise-ui/sdk-preview`. The consumer must install
the admitted private SDK, explicitly opt in to its full-document stylesheet
and configure the provider. The generated wrapper does not add imports for CSS,
a provider, or component implementation files and does not alter project configuration.

Before accepting installed wrapper generation, independently verify the
installed private CLI and SDK, the canonical project path, exact approved
SDK archive/lock/receipt and actual package identity, existing canonical
target parent within that project, absence of path aliases/symlinks and an
exclusive non-overwriting destination. Accept explicit write intent only
after those checks; never interpret a lexical parser success as permission
or evidence of installation. Keep generation separate from copying
components or adding dependencies.

Pure contract only:

```sh
node --test packages/cli/tests/generate-wrapper.test.ts
```

The executable imports the filesystem executor, which imports this parser.
The exported metadata runner and source-plan module remain read-only and
cannot dispatch wrapper writes. The compiled closure adds exactly those two
modules; actual installed generation requires its own verified SDK fixture.
