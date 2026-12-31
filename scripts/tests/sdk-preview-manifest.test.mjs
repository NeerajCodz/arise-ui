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

test('emitted Radix context is approved only as the exact declaration-only locked package', () => {
  const specifier = '@radix-ui/react-context';
  const args = { runtimeImports: [], declarationImports: [specifier], packageJson, lock };
  assert.equal(createPrivateSdkPreviewManifest(args).dependencies[specifier], '1.1.2');
  for (const runtimeImports of [[specifier], [specifier + '/dist/index']]) {
    assert.throws(() => createPrivateSdkPreviewManifest({ ...args, runtimeImports, approvedAdditionalDependencies: [specifier] }), /Unapproved or invalid SDK import/);
  }
  const different = structuredClone(lock);
  const record = different.packages['node_modules/' + specifier];
  record.version = '1.1.3';
  record.resolved = 'https://registry.npmjs.org/@radix-ui/react-context/-/react-context-1.1.3.tgz';
  assert.throws(() => createPrivateSdkPreviewManifest({ ...args, lock: different }), /declaration-only pin/);
  assert.throws(() => createPrivateSdkPreviewManifest({ ...args, declarationImports: ['@radix-ui/react-collection'] }), /Unapproved or invalid SDK import/);
});

test('the retained Vercel React adapter requires its exact direct core peer companion in the private manifest', () => {
  const root = structuredClone(packageJson);
  const rootLock = structuredClone(lock);
  for (const name of ['@ui-sdk/react','@ui-sdk/core']) {
    assert.equal(root.dependencies[name], '0.1.0-beta.26');
    assert.equal(root.devDependencies[name], undefined);
    assert.equal(rootLock.packages[''].dependencies[name], '0.1.0-beta.26');
    assert.equal(rootLock.packages['node_modules/'+name].dev, undefined);
  }
  const args = {
    runtimeImports: ['@ui-sdk/react/segmented-control','@ui-sdk/react/meter'],
    declarationImports: ['react'],
    packageJson: root,
    lock: rootLock,
  };
  assert.deepEqual(createPrivateSdkPreviewManifest(args).dependencies, {
    '@ui-sdk/core': '0.1.0-beta.26',
    '@ui-sdk/react': '0.1.0-beta.26',
  });
  assert.deepEqual(createPrivateSdkPreviewManifest({...args,runtimeImports:['@ui-sdk/react/meter']}).dependencies, {
    '@ui-sdk/core':'0.1.0-beta.26','@ui-sdk/react':'0.1.0-beta.26',
  });
  assert.deepEqual(createPrivateSdkPreviewManifest({...args,runtimeImports:[]}).dependencies, {});
  const missingCore = structuredClone(root);
  delete missingCore.dependencies['@ui-sdk/core'];
  assert.throws(() => createPrivateSdkPreviewManifest({...args,packageJson:missingCore}), /Vercel UI SDK peer/);
  const floating = structuredClone(root);
  floating.dependencies['@ui-sdk/core'] = '^0.1.0-beta.26';
  assert.throws(() => createPrivateSdkPreviewManifest({...args,packageJson:floating}), /Vercel UI SDK peer/);
  const mismatch = structuredClone(rootLock);
  mismatch.packages['node_modules/@ui-sdk/react'].peerDependencies['@ui-sdk/core'] = '^0.2.0';
  assert.throws(() => createPrivateSdkPreviewManifest({...args,lock:mismatch}), /Vercel UI SDK peer/);
  const optional = structuredClone(rootLock);
  optional.packages['node_modules/@ui-sdk/react'].peerDependenciesMeta['@ui-sdk/core']={optional:true};
  assert.throws(() => createPrivateSdkPreviewManifest({...args,lock:optional}), /Vercel UI SDK peer/);
});
