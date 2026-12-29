# Preparatory SDK-backed wrapper parser

This is a pure request and content contract, **not a live CLI command**. Do not
invoke it as an installed command or claim file generation is available.

Proposed syntax:

```text
generate-wrapper system-panel --project <relative-project-or-.> --target <project-relative-file.tsx> [--dry-run|--write]
```

Both paths must be explicit, use portable slash-separated ASCII path segments,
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
a provider, or component implementation files and does not change the project.

Before any future write executor is exposed, independently verify the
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

The parser is intentionally not imported by the live CLI entry, runner or
source-plan module. Existing compiled ten-module closure and help stay
unchanged until a separate reviewed implementation.
