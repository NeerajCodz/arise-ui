import assert from 'node:assert/strict';
import test from 'node:test';

test('the browser canary resolves only one exact emitted lazy family chunk and refuses unsafe or ambiguous paths', async () => {
  const { resolveLargeButtonChunk } = await import('../handler-loading-browser-contract.mjs');
  const key = '"../components/large/button.tsx"';
  const manifest = key + ':()=>b(()=>import("./button-A_b-7.js"),[])';
  const asset = 'button-A_b-7.js';
  assert.equal(resolveLargeButtonChunk([manifest], [asset]), asset);
  assert.equal(resolveLargeButtonChunk([key + ':()=>import("./button-A_b-7.js")'], [asset]), asset);
  assert.throws(() => resolveLargeButtonChunk([manifest,manifest], [asset]));
  assert.throws(() => resolveLargeButtonChunk([manifest], []));
  assert.throws(() => resolveLargeButtonChunk([key + ':()=>import("../button-A_b-7.js")'], [asset]));
  assert.throws(() => resolveLargeButtonChunk(['"../components/pill/button.tsx":()=>import("./button-A_b-7.js")'], [asset]));
});

test('pending-browser witness rejects replay, wrong dimensions, a substituted node or unbounded motion', async () => {
  const { assertPendingHandlerLoading } = await import('../handler-loading-browser-contract.mjs');
  const normal = { count: 1, same: true, nativeButtons: 0, width: 96, height: 40,
    animationName: 'arise-handler-loading-pulse', animationDuration: '1.2s', animationIterations: '2', opacity: .9 };
  const stationary = { ...normal, animationName: 'none', opacity: 1 };
  assert.doesNotThrow(() => assertPendingHandlerLoading(normal, 'normal'));
  assert.doesNotThrow(() => assertPendingHandlerLoading(stationary, 'reduced', normal));
  assert.doesNotThrow(() => assertPendingHandlerLoading(stationary, 'forced', normal));
  for (const changed of [{ count: 2 }, { same: false }, { nativeButtons: 1 }, { width: 120 },
    { animationIterations: 'infinite' }, { animationDuration: '2s' }, { opacity: .5 }]) {
    assert.throws(() => assertPendingHandlerLoading({ ...normal, ...changed }, 'normal'));
  }
  assert.throws(() => assertPendingHandlerLoading(normal, 'reduced', normal));
  assert.throws(() => assertPendingHandlerLoading({ ...stationary, opacity: .9 }, 'forced', normal));
  assert.throws(() => assertPendingHandlerLoading({ ...stationary, height: 40.25 }, 'forced', normal));
});
