# Private SDK consumer fixture (proposed, not executed)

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

CSS is explicitly imported by package subpath and includes the documented app-shell rules; there is no claim of an isolated CSS embed. The sample's own minimal inline layout is not evidence of SDK style correctness.
