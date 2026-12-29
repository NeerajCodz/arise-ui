import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createPrivateSdkPreviewManifest } from '../sdk-preview-manifest.mjs';

const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));

test('private preview exposes only built web entry, generated declaration tree and opt-in CSS', () => {
  const manifest = createPrivateSdkPreviewManifest({
    runtimeImports: ['react/jsx-runtime', 'react-dom/client', 'clsx', '@radix-ui/react-direction'],
    declarationImports: ['react', '@radix-ui/react-dialog'],
    packageJson,
    lock,
  });
  assert.equal(manifest.private, true);
  assert.deepEqual(Object.keys(manifest.exports), ['.', './styles.css']);
  assert.deepEqual(manifest.exports['.'], {
    types: './types/packages/ui/src/index.d.ts', import: './dist/index.js',
  });
  assert.equal(manifest.exports['./styles.css'], './dist/styles.css');
  assert.deepEqual(manifest.files, ['dist', 'types', 'README.md']);
  assert.deepEqual(manifest.sideEffects, ['**/*.css']);
  assert.equal(manifest.publishConfig, undefined);
  assert.equal(manifest.bin, undefined);
  assert.equal(manifest.license, undefined);
  assert.deepEqual(manifest.peerDependencies, { react: '^19.0.0', 'react-dom': '^19.0.0' });
  assert.deepEqual(manifest.dependencies, {
    '@radix-ui/react-dialog': '1.1.15',
    '@radix-ui/react-direction': '1.1.1',
    clsx: '2.1.1',
  });
});

test('rejects unknown external, app-only, alias and traversal specifiers', () => {
  for (const id of ['fake-lib', 'express', '@google/genai', 'dotenv', 'vite', '@/ui/internal', 'react/../dotenv']) {
    assert.throws(() => createPrivateSdkPreviewManifest({ runtimeImports: [id], declarationImports: [], packageJson, lock }), /Unapproved or invalid SDK import/);
  }
});

test('rejects a transitive type dependency until promoted to an explicitly reviewed direct dependency', () => {
  assert.ok(lock.packages['node_modules/@radix-ui/react-primitive']);
  const args = {
    runtimeImports: [], declarationImports: ['@radix-ui/react-primitive'], packageJson, lock,
  };
  assert.throws(() => createPrivateSdkPreviewManifest(args), /Unapproved or invalid SDK import/);
  const manifest = createPrivateSdkPreviewManifest({
    ...args, approvedAdditionalDependencies: ['@radix-ui/react-primitive'],
  });
  assert.equal(manifest.dependencies['@radix-ui/react-primitive'], lock.packages['node_modules/@radix-ui/react-primitive'].version);
});

test('requires exact integrity-bearing lock records without guessing versions or allowing server packages', () => {
  const partial = structuredClone(lock);
  delete partial.packages['node_modules/clsx'].integrity;
  assert.throws(() => createPrivateSdkPreviewManifest({ runtimeImports: ['clsx'], declarationImports: [], packageJson, lock: partial }), /Missing locked integrity/);
  assert.throws(() => createPrivateSdkPreviewManifest({
    runtimeImports: [], declarationImports: ['express'], packageJson, lock,
    approvedAdditionalDependencies: ['express'],
  }), /Unapproved or invalid SDK import/);
});

test('a canonical exact-length SRI and the package-specific registry tarball path are required', () => {
  const args = {
    runtimeImports: ['clsx'], declarationImports: [], packageJson,
  };
  for (const integrity of ['sha512-AAAA', 'sha512-' + Buffer.alloc(64).toString('base64').replace(/=+$/, '')]) {
    const altered = structuredClone(lock);
    altered.packages['node_modules/clsx'].integrity = integrity;
    assert.throws(() => createPrivateSdkPreviewManifest({ ...args, lock: altered }), /Missing locked integrity/);
  }
  for (const [name, url] of [
    ['clsx', 'https://registry.npmjs.org/cmdk/-/cmdk-1.1.1.tgz'],
    ['@radix-ui/react-dialog', 'https://registry.npmjs.org/@radix-ui/react-dialog/-/react-dialog-1.1.14.tgz'],
  ]) {
    const altered = structuredClone(lock);
    altered.packages['node_modules/' + name].resolved = url;
    assert.throws(() => createPrivateSdkPreviewManifest({ ...args, runtimeImports: [name], lock: altered }), /Missing locked integrity/);
  }
});

test('explicit additional approvals cannot admit app-only Express declarations', () => {
  assert.throws(() => createPrivateSdkPreviewManifest({
    runtimeImports: [], declarationImports: ['@types/express'], packageJson, lock,
    approvedAdditionalDependencies: ['@types/express'],
  }), /Unapproved or invalid SDK import/);
});
