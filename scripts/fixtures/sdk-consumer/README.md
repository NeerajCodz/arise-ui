# Private SDK consumer fixture

The [passing CI job](https://github.com/NeerajCodz/arise-ui/actions/runs/52657049851/job/162955926935)
built and installed the private web SDK outside the checkout and passed separate
Chromium checks for both the direct import and a generated SystemPanel wrapper.
Follow the [pinned staging workflow](https://github.com/NeerajCodz/arise-ui/blob/b073639b8f5b9613f6f26edab187616fb1e57ef9/.github/workflows/ci.yml#L150-L247)
for the reviewed pack and isolated install. The run does not expose a
downloadable tarball, and the host sentinel below has not been run.

These are fixture templates, not an in-repository app, installable package, or browser acceptance receipt. Copy each `.template` file to a **fresh directory outside the repository**, stripping only that final suffix. The staging workflow must supply its own verified `package.json` and lock; do not copy repository `node_modules` or use aliases, Vite source mappings, symlinks, or ancestor dependency resolution.

Use the actual reviewed private tarball plus exact locked react@19.2.4, react-dom@19.2.4, react-router-dom@7.13.1 (and react-router@7.13.1 via its dependency), TypeScript 5.8.3, Vite 6.4.1, @types/react 19.2.14 and @types/react-dom 19.2.3. The fixture must have its separately verified complete transitive lock. If offline cache/lock is unavailable, mark the fixture blocked instead of fetching or bypassing integrity.

From that isolated fixture after approval of the lock:

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
node --experimental-import-meta-resolve verify-resolution.mjs
node node_modules/typescript/bin/tsc -p tsconfig.json
node node_modules/vite/bin/vite.js build
```

Resolution checks require one locked and physically installed React/ReactDOM package each (19.2.4), the same canonical realpath for parent-aware ESM imports from the fixture, SDK, ReactDOM/client, Router DOM and Router core locations, plus supplemental require-condition checks. This is a necessary static check, not proof of runtime context identity or standalone support. Verify production bundle files and all local resources; serve the actual built consumer at a loopback-only strict port with installed Chrome, no sandbox bypass. Don't claim browser acceptance from source fixture tests or the showcase build.

## Browser assertions to run against the genuine built consumer

- Await actual `#default-button` and `#angular-button` native buttons. Check expected distinct family class tokens (default `rounded-md` and `bg-[var(--df-surface)]`; angular `font-mono` and `bg-[var(--ac-bg)]`) **and** computed angular clip-path vs default `none`, with a real nonempty background/border color and token in `#accent-token`. Neither loading skeleton nor failed-load text may satisfy the gate. Click `#switch-version`; `#current-version` becomes angular-corner and `#inherited-button` acquires the angular style.
- Verify `#theme-mode` and `#color-theme` report cyan, `#color-data` present, `#panel-ref` SECTION, heading labels the actual section; `#notice` has no live alert/status announcement or aria-live polite/assertive on wrapper/descendants and dismisses via its native control.
- Type into `#consumer-input` via real keyboard; `#input-value` changes. Click ordinary default, angular and native child buttons without submits. Check the disabled button’s actual native disabled state and unchanged click counter; no pointer click is simulated on that disabled button. Submit exactly once via `#submit-button`, reset via `#reset-button`, verify counts and reset value. Native slot anchor has distinct #slot-target fragment href and no button type; click to verify the browser hash without submitting the form. `#custom-dialog-trigger` is a real native `type="button"` with `data-type="outline"` and dialog aria-haspopup, opens dialog in enclosing form without submission; Escape closes and restores actual focus.
- Open Select, confirm visible trigger label Alpha, choose Beta, verify visible trigger label Beta and `#select-value`; choose RadioGroup second using keyboard or pointer, verify `#radio-value` and checked state. Spinner contains role/status loading label (not just an outer wrapper). The distinct Card root contains the actual H3 title and content, and that content contains the actual fixture form.
- `#named-typography` is a real H2 with border family font-mono class; `#fallback-typography` is semantic H2 without that named-part style and `#typography-parts` reports H2-present for border. Do not claim every typography family or unsupported part is verified.
- `#native-pagination` (outside Router) has normal `#target` href; click and verify document fragment. `#router-link` in MemoryRouter has /second href; click and verify `#router-location` changes from /first to /second while the browser document URL stays unchanged. This tests actual shared Router context rather than only an anchor's href.
- At 320/768/1440 width verify horizontal document and selected control bounds. Exercise pointer and keyboard interactions at desktop width, verify keyboard focus has a nonzero visible outline or changed visible ring, reduced motion behavior, no runtime exceptions/failed local chunks or external requests. Capture precise receipts, including failures. Do not claim pixel contrast, native/SSR/CJS, all families, or publish readiness.

## Full-document opt-in, not a scoped embed

The preview assumes the consuming app owns its document. The candidate CSS
filter removes the remote font import only; `styles.css` retains Tailwind
Preflight, global `:root` tokens and `body` theme rules. Separately, mounting
`UIProvider` composes ThemeProvider and ColorProvider, which set
`document.documentElement`'s `data-theme` and CSS variables. ThemeProvider reads
and writes the default localStorage key `theme-mode`; ColorProvider writes
`color-theme`. They do not restore the host's previous values on unmount.
Default Dialog and Select use Radix portals without a custom container and
therefore mount under `document.body`, outside the consumer mount DOM, while retaining React provider ownership.
Even omitting the stylesheet does not make the providers nonmutating.
The sample's own minimal inline layout is not evidence of SDK style correctness.

### Planned host sentinel control (not run)

Run only in a fresh disposable loopback consumer document and browser profile,
never against an existing site or its preference storage. Bind observations to
the actual packed SDK and production consumer build.

1. Use a plain host heading, paragraph and button outside `#root` with no inline
   resets. Capture the initial computed body margin, body foreground/background,
   heading font size/margins and button font before loading the SDK CSS. Load
   the genuine emitted stylesheet alone in the same control document (not
   reconstructed CSS); capture the same computed fields. Record actual changes
   to the sibling host elements and any outside-root body styles. This
   distinguishes document-wide CSS from provider mutations.
2. Before mounting the fixture, give the document root a distinct synthetic
   `data-theme` and inline `--df-accent` value; put distinct **invalid** sentinel
   values into the fixture origin's `theme-mode` and `color-theme` keys, so the
   default-mode lookup cannot select a different valid theme; the `color-theme` sentinel demonstrates the provider overwrite rather than a saved-mode lookup. Also set an
   unrelated CSS variable and unrelated storage key. After mounting
   `<UIProvider defaultMode="cyan" defaultTheme="cyan">` and after actual
   `#color-data` reports present, check root data-theme equals cyan,
   `--df-accent` matches the reported `#accent-token`, and both intended
   preference keys equal cyan. The unrelated sentinels must remain unchanged.
   Record the computed token on an outside-root sibling to show inheritance.
3. Open the default dialog and select in separate interactions. Assert the
   actual dialog/listbox is contained by `document.body` and not by `#root`;
   retain the existing Escape/focus/selection canaries. Do not mistake
   React-tree ownership for DOM containment.
4. Unmount the provider in a dedicated disposable control (not by navigating
   away). Record the remaining root attributes/style and preference values;
   current source does not restore the previous host theme. This is a
   documented limitation, not an isolation success criterion. The control
   is complete only with recorded observations, not from static imports or
   a screenshot.

This plan observes the current full-document boundary. It does not establish
safe embedding in another host, independently themed subtrees, shadow DOM
compatibility, global cleanup, or accessibility isolation. Those require a
separate scoped theme/CSS and portal design with its own acceptance tests.

## Separate generated-wrapper fixture

The wrapper lane is a **fresh** outside-checkout SDK consumer; it does not modify
the prior accepted direct consumer. It reuses the exact verified local SDK pack,
root-approved projected lock, and a new disposable offline cache copy. In the
wrapper variant, only SystemPanel's runtime and type imports are redirected to
a local generated file. All previous public controls, provider/lease and
browser failure/readback checks remain.

After verified SDK installation and peer/member checks, the actual verified
installed private CLI (while its own synchronous fixture remains alive) runs
the explicit stable-project acknowledged local command with its default dry-run,
then explicit write to the already existing empty generated parent, then repeat
write refusal. Exact independent expected wrapper bytes and file identity,
root entries, SDK package, manifest, lock, original fixture sources and copied
pack receipt/tarball remain checked. The generated file precedes the **new**
strict TypeScript compiler and Vite production build. A separate wrapper
receipt links the new consumer build receipt, package and lock identities,
generated source digest and the CLI's actual installed-bin receipt. The browser
verifies both receipt digests and readback before reporting generated import
acceptance. No source-copy, public distribution, general project installer,
automatic package/config/CSS edits, or hostile-concurrency claim.
