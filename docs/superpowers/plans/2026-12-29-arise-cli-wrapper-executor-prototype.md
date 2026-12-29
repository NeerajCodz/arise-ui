# Local SystemPanel wrapper filesystem prototype

This Linux prototype is wired into the executable only; the metadata runner
is still read-only. Use initially from a reviewed harness against a new,
exclusively owner-controlled disposable project. The explicit
`--acknowledge-stable-project` flag attests that scope; it does not prove
that other writers are absent. Installed wrapper acceptance remains pending.

The pure parser accepts only `generate-wrapper system-panel` with explicit
portable relative project (or `.`) and `.tsx` destination. Dry-run is the
default. The executor checks canonical cwd, project and existing parent,
directory ownership and absence of group/world write permissions,
realpath/no-symlink identity, and no nested target package/dependency scopes. Exact-name collisions are checked on this Linux filesystem; no case-insensitive portability guarantee is claimed.
It refuses a missing parent or any occupied destination, including an
identical or dangling target. No directories are created.

The project must be private and directly declare
`file:./arise-ui-sdk-preview-0.0.0.tgz` (or canonical `file:` basename) with the
local archive file present. The fixture-local installed SDK package must
have the expected private name/version, ESM entry, CSS and type exports,
with the actual exported files regular and nonempty. This checks local
identity and paths **only**, not archive contents, lock integrity, receipt
provenance, package resolution, typecheck or build. No SDK code is imported
or executed. The separate acceptance-side trusted pack/lock/installed-member
proof remains mandatory in a real fresh fixture; it is not a user-facing
wrapper argument or an old consumer-build receipt requirement.

With explicit write intent only, recheck the inspected identities and
create the one destination exclusively with
`O_CREAT | O_EXCL | O_WRONLY | O_NOFOLLOW`, validate the fd, write fixed
re-export bytes, fsync, close, and verify identity/content and project
inputs. There is no overwrite, npm invocation, package/lock/config change,
source copy, CSS/provider injection or automatic cleanup after uncertain
creation. A failure after attempting exclusive open reports possible
creation rather than claiming no write.

The normal Node path-based open does not atomically protect ancestor
directories against a different concurrent writer. The leaf flags and
before/after inode checks are not proof of race-free general project
writes. This prototype intentionally assumes stable private fixture custody;
arbitrary/shared projects and adversarial concurrent path replacement are
outside scope and require separately reviewed anchored resolution.

Tests use disposable **synthetic** local metadata and deliberately
non-executable SDK fixture content, not a genuine SDK installation.

```sh
node --test packages/cli/tests/generate-wrapper-executor.test.ts
```

The next genuine acceptance must use an independently verified fresh SDK
fixture, generate before a new strict compile/build/browser receipt, and
verify actual re-export usage. The source executable exposes the narrow command, but this prototype does not itself qualify the installed bin or SDK integration.
