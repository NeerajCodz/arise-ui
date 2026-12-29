# Private Arise CLI build candidate

**Status: source/fixture contract only until the locked compiler and isolated compiled smoke pass.** The existing source CLI and the provisional private bin are not a published package, not a copy-in installer, and not proof that the web SDK is ready. Catalog source paths remain metadata, not files distributed by this CLI.

The registry imports its family inventory from `packages/core` directly. This allows the CLI, registry and core source closure to run without the showcase, React, Tailwind, or the UI tree. The compiler config is separate from the Vite application and rewrites local TypeScript import extensions into Node-compatible ESM JavaScript. Its output preserves the three internal packages' relative layout under a private staging directory, which excludes the repository's app and tests. `@arise-ui/cli-preview` and `arise-ui-preview` are provisional local names only.

On a trusted successful root lockfile installation, use the existing locked TypeScript compiler. Start with a fresh candidate directory; do not overwrite an existing or unrelated stage.

```sh
node --test scripts/tests/cli-candidate-contract.test.mjs
# Stop if this path already exists; select a fresh checkout for the build.
test ! -e build/arise-cli-preview && \
  node node_modules/typescript/bin/tsc -p tsconfig.cli.candidate.json && \
  node scripts/cli-candidate-contract.mjs
```

The staging command requires the exact twelve nonempty compiled `.js` modules in the current CLI/registry/core source closure (including `cli/src/plan.js` and the two wrapper parser/executor modules), allows only their ancestor directories, and checks the bin shebang. Missing modules, any extra files/directories, and symlinks are rejected before creating a private manifest without overwriting an existing one. Future changes to the source dependency graph must update this reviewed allowlist. This is a structural check, not a compiler substitute. The source-only fixture proves `doctor` and the inspection-only `plan` can run with just the three source packages on Node.js 24; it does not prove installed TypeScript inside `node_modules` works.

For actual compiled acceptance, copy the staged candidate directory into a newly created temporary directory outside the checkout, with no project `node_modules` or package links. Run `node <copied-stage>/dist/cli/src/cli.js doctor`, `list --query System`, `plan button --target components/button.tsx --dry-run` (which must report `writes=0`), `help` and refusal checks for init/add and unavailable wrapper generation (which must exit nonzero), using the temporary directory as the working directory. Verify there are no app-source imports, dependency installations, or writes other than explicitly planned command output, and confirm actual catalog results and honest metadata-only wording. Help distinguishes source and installed invocations, metadata commands and the acknowledged narrow wrapper write. Any new command has its own acceptance, including dry-run/path safety for copy-in planning.

## Separate installed-bin gate (not yet executed)

Only after the locked compiler and copied-stage smoke pass, run on Linux:

```sh
node --test scripts/tests/cli-pack-smoke.test.mjs
node scripts/cli-pack-smoke.mjs
```

The gate accepts only the twelve compiled JS files and exact private manifest.
It copies their bytes into a fresh disposable directory outside the checkout,
uses isolated npm configuration/cache, and validates a local offline ignored-scripts
pack dry-run and actual archive against the exact 13-file byte inventory,
including the executable archive bin. It then generates a lock with
`npm install --package-lock-only --offline --ignore-scripts --no-audit --no-fund --workspaces=false --package-lock=true --lockfile-version=3`
for a fixture containing the verified local tarball only. Before
`npm ci --offline --ignore-scripts --no-audit --no-fund --workspaces=false --package-lock=true --bin-links=true`,
the lock must contain just the fixture and the exact integrity-bound local CLI
package with no registry entries, links, lifecycle scripts or dependencies.

Check every installed package file against the archive inventory, the installed
bin's mode and symlink to the fixture package, and invoke that absolute linked
binary directly from a separate empty cwd. The same doctor/list/plan/help and
init/add and unavailable-wrapper refusal controls must pass without cwd writes. The no-dependency CLI fixture has no SDK project: it must never create a wrapper there. The gate logs tarball
and fixture-lock SHA-256, exact file and command counts, then removes only its
own fresh scratch directory. It does not publish, globally install, invoke
npm exec/npx, or fall back online. The fixture tests use synthetic bytes and
never pack or install. Until actual execution, installed-bin behavior remains
unverified for this twelve-module candidate. Actual wrapper generation is a separate gate on a fresh independently verified SDK fixture before a new strict compile/build/browser receipt.

Public package name, licensing, publication, actual `init/add` writes, native
and web SDK acceptance remain separate gates. Enable this gate independently
after the foundation review rather than treating it as already-completed web
SDK acceptance.
