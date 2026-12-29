import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Exercise the actual public discovery function and real component file resolution
// without evaluating React modules. A synthetic evaluation failure checks that
// the result means a successful import, not merely an existing file.
const uiRoot = new URL('../../', import.meta.url);
const loaderUrl = new URL('utils/version-loader.ts', uiRoot).href;
const resolvedComponents = new Set();
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    const resolved = nextResolve(specifier, context);
    if (context.parentURL === loaderUrl && /^\.\.\/components\/[^/]+\/[^/]+\.tsx$/.test(specifier)) {
      resolvedComponents.add(resolved.url);
    }
    return resolved;
  },
  load(url, context, nextLoad) {
    if (!resolvedComponents.has(url)) return nextLoad(url, context);
    return {
      format: 'module',
      shortCircuit: true,
      source: url.endsWith('/default/table.tsx')
        ? 'throw new Error("fixture evaluation failed")'
        : 'export default null;',
    };
  },
});
test.after(() => hook.deregister());

const { getAvailableVersions } = await import(loaderUrl);
const { VERSIONS } = await import(new URL('types/common.ts', uiRoot).href);

test('button discovery visits every actual family in canonical order', async () => {
  assert.deepEqual(await getAvailableVersions('button'), [...VERSIONS]);
});

test('sparse discovery returns only exact family modules, not fallback', async () => {
  assert.deepEqual(await getAvailableVersions('status-bar'), ['ghost', 'glass-morphism']);
  assert.deepEqual(await getAvailableVersions('empty-state'), ['padding', 'tech-panel', 'terminal-window']);
});

test('missing or throwing module is not advertised as available', async () => {
  assert.deepEqual(await getAvailableVersions('fixture-missing-component'), []);
  assert.deepEqual(await getAvailableVersions('table'), VERSIONS.filter(version => version !== 'default'));
});
