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

The staging command requires the exact ten nonempty compiled `.js` modules in the current CLI/registry/core source closure (including `cli/src/plan.js`), allows only their ancestor directories, and checks the bin shebang. Missing modules, any extra files/directories, and symlinks are rejected before creating a private manifest without overwriting an existing one. Future changes to the source dependency graph must update this reviewed allowlist. This is a structural check, not a compiler substitute. The source-only fixture proves `doctor` and the inspection-only `plan` can run with just the three source packages on Node.js 24; it does not prove installed TypeScript inside `node_modules` works.

For actual compiled acceptance, copy the staged candidate directory into a newly created temporary directory outside the checkout, with no project `node_modules` or package links. Run `node <copied-stage>/dist/cli/src/cli.js doctor`, `list --query System`, `plan button --target components/button.tsx --dry-run` (which must report `writes=0`), `help` and an unsupported command (which must exit nonzero), using the temporary directory as the working directory. Verify there are no app-source imports, dependency installations, or writes other than explicitly planned command output, and confirm actual catalog results and honest metadata-only wording. The source CLI help still describes its repository invocation; revise help with the CLI command owner before claiming a usable installed bin. Any new command has its own acceptance, including dry-run/path safety for copy-in planning.

No tarball or installation is performed by this change. Only after actual compile and isolated smoke receipts, a separate private `npm pack --offline --ignore-scripts` and clean fixture install can verify the allowlist, executable bin mode, Node resolution and CLI behavior. Public package name, licensing, publication, actual `init/add` writes, native and web SDK acceptance remain separate gates.
