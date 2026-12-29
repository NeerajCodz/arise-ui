import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const json = (file) => JSON.parse(read(file));

test('Arise workspace and both lockfiles have the same private identity', () => {
  const pkg = json('package.json');
  const lock = json('package-lock.json');
  assert.equal(pkg.name, 'arise-ui');
  assert.equal(pkg.private, true);
  assert.equal(lock.name, pkg.name);
  assert.equal(lock.packages[''].name, pkg.name);
  assert.match(read('bun.lock'), /"workspaces":\s*\{\s*"":\s*\{\s*"name":\s*"arise-ui"/);
  assert.equal(json('metadata.json').name, 'Arise UI');
  assert.match(read('index.html'), /<title>Arise UI<\/title>/);
});

test('the private UI source package exports the existing implementation without copying it', () => {
  const pkg = json('package.json');
  const sdk = json('packages/ui/package.json');
  assert.equal(sdk.name, '@arise-ui/ui');
  assert.equal(sdk.private, true);
  assert.equal(sdk.version, pkg.version);
  assert.deepEqual(sdk.exports, { '.': './src/index.ts' });
  assert.deepEqual(sdk.peerDependencies, {
    react: pkg.dependencies.react,
    'react-dom': pkg.dependencies['react-dom'],
  });
  const entry = new URL(sdk.exports['.'], new URL('packages/ui/', root));
  const source = readFileSync(entry, 'utf8');
  const reexport = /^export \* from ['"]([^'"\n]+)['"];$/m.exec(source);
  assert.ok(reexport, 'source entry must re-export the established UI barrel');
  const target = new URL(`${reexport[1]}.ts`, entry);
  assert.equal(fileURLToPath(target), fileURLToPath(new URL('src/ui/index.ts', root)));
  assert.ok(existsSync(target));
});

test('TypeScript and Vite point to the same private source entry', () => {
  assert.deepEqual(json('tsconfig.json').compilerOptions.paths['@arise-ui/ui'], ['./packages/ui/src/index.ts']);
  assert.match(read('vite.config.ts'), /'@arise-ui\/ui': path\.resolve\(__dirname, '\.\/packages\/ui\/src\/index\.ts'\)/);
  assert.equal(json('package.json').scripts.build, 'vite build');
});

test('Vite does not define a Gemini key in browser code or load unscoped environment variables', () => {
  const config = read('vite.config.ts');
  assert.doesNotMatch(config, /\bGEMINI_API_KEY\b/);
  assert.doesNotMatch(config, /\bloadEnv\s*\([^)]*,\s*(['"])\1\s*\)/);
});
