# Installed wrapper acceptance handoff (prepared, not executed)

`withVerifiedInstalledCli(visitor)` is an internal synchronous handoff that
runs the original locked local CLI archive/isolated install/standalone smoke
first, then hands the visitor its actual absolute linked executable and
frozen tarball/fixture-lock receipt while the scratch directory is alive.
It rechecks the immutable CLI inputs, copied archive stage, original archive
and installed member/bin identity before and after the visitor. The normal
CLI gate uses a no-op visitor; it still verifies all standalone success and
refusal canaries. Scratch is cleaned in the same finally block. This is not a
persistent installed-bin path or a way to accept an asynchronous task.
Synthetic tests exercise the inner inspected-bin lifetime without executing,
packing or installing the synthetic binary; they are not real CLI receipts.

## Separate real SDK wrapper lane (next implementation)

Keep the existing packed SDK browser lane and its accepted fixture immutable.
Use a fresh, equivalently approved project with a separately reviewed
wrapper-specific fixture manifest/template mode derived from the exact SDK
pack receipt. Its reviewed main and type-contract templates import the
generated `./generated/SystemPanel` (including `SystemPanelProps`) rather
than the SDK root for that canary; create only the empty generated parent
in preparation. As in the existing consumer runner, verify the actual
archive/root lock/trusted producer context, projected fixture lock,
host-compatible approved cache bytes, offline npm ci, installed SDK file
identity and singleton peer resolution. Do not reuse an old consumer-build
receipt or mutate the old fixture.

Invoke the verified installed CLI from inside `withVerifiedInstalledCli`'s
synchronous visitor, with the new canonical SDK project as working
directory, using the existing isolated environment and the absolute bin,
never a source runner, npx or PATH fallback. Call the narrow command:

```text
generate-wrapper system-panel --project . --target generated/SystemPanel.tsx --acknowledge-stable-project
generate-wrapper system-panel --project . --target generated/SystemPanel.tsx --acknowledge-stable-project --write
```

Observe dry-run leaves the target absent and writes=0, write yields exactly
the fixed commented public re-export bytes and writes=1, repeat write refuses
without changing the same file. Verify exact package.json, package-lock.json,
SDK tarball/receipt, installed SDK member identities, reviewed templates and
other fixture inputs remained unchanged; only the single expected output
exists in the generated parent. The CLI receipt and wrapper SHA identify the
new canary, not a general-purpose installer or hostile-concurrency safety.

Then run the actual fixture's locked TypeScript strict check and Vite
production build, with both templates importing the wrapper, using the same
success gates as the original SDK consumer runner. Generate a new separate
receipt binding CLI tarball/lock, wrapper path+SHA, SDK tarball/root/fixture
lock and manifest identities, and exact dist hashes. Run the existing
SystemPanel heading/ref and browser canaries against that new dist only.
Do not silently run on a source wrapper or infer success from standalone
CLI smoke.

A future reviewed acceptance integration may parameterize the existing
fixture prepare/inspect/verify functions with an explicit wrapper variant
and run the installed-bin visitor as its post-install, pre-typecheck hook.
Ordinary fixture templates, install and receipt gates must remain unchanged.
No real wrapper acceptance run or CI wiring is enabled by this handoff.
