import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
const jsonRoot = new URL('../../config/components/', import.meta.url).href;
const hook = registerHooks({load(url, context, nextLoad) {
  if (url.startsWith(jsonRoot) && url.endsWith('.json')) {
    return {format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(JSON.parse(readFileSync(new URL(url), 'utf8')))};`};
  }
  return nextLoad(url, context);
}});
const { VERSIONS, resolveKnownVersion } = await import('../../types/common.ts');
const { getVersionCssVariables, getVersionTokenPrefix } = await import('../version-token-loader.ts');
hook.deregister();
test('public version catalog exactly matches implementation folders', () => {
  const folders = readdirSync(new URL('../../components/', import.meta.url), {withFileTypes: true}).filter(entry => entry.isDirectory() && !entry.name.startsWith('_')).map(entry => entry.name).sort();
  assert.deepEqual([...VERSIONS].sort(), folders);
  for (const version of folders) assert.equal(resolveKnownVersion(version), version);
});
test('every version has namespaced tokens, and pill uses its actual angular corner namespace', () => {
  for (const version of VERSIONS) {
    const prefix = getVersionTokenPrefix(version);
    assert.match(prefix, /^[a-z]{2}$/);
    assert.ok(Object.keys(getVersionCssVariables(version)).some(key => key.startsWith(`--${prefix}-`)), `missing ${version} namespace`);
  }
  assert.equal(getVersionTokenPrefix('pill'), 'ac');
  assert.deepEqual(getVersionCssVariables('pill'), getVersionCssVariables('angular-corner'));
  assert.ok(getVersionCssVariables('pill')['--ac-edge-light']);
  assert.ok(getVersionCssVariables('honey-comb')['--hc-hex-hover']);
  assert.ok(getVersionCssVariables('raised')['--ra-shadow']);
});
test('unknown version names, including inherited object keys, use default tokens', () => {
  for (const version of ['not-a-version', 'constructor', '__proto__', 'toString']) {
    assert.equal(resolveKnownVersion(version), 'default');
    assert.equal(getVersionTokenPrefix(version), 'df');
    assert.deepEqual(getVersionCssVariables(version), getVersionCssVariables('default'));
  }
});

test('canonical version inventory cannot be modified before registry consumption', () => {
  const before = [...VERSIONS];
  assert.equal(Reflect.set(VERSIONS, 0, 'test-mutated-family'), false);
  assert.throws(() => VERSIONS.push('test-injected-family'), TypeError);
  assert.deepEqual(VERSIONS, before);
  assert.equal(resolveKnownVersion(before[0]), before[0]);
  assert.equal(resolveKnownVersion('test-injected-family'), 'default');
});

test('spinner showcase forwards canonical versions without a stale identity map', () => {
  const source = readFileSync(new URL('../../../pages/showcases/data-display/SpinnerShowcase.tsx', import.meta.url), 'utf8');
  assert.match(source, /import \{ VERSIONS \} from '@\/ui\/types\/common';/);
  assert.match(source, /\bversions=\{\[\.\.\.VERSIONS\]\}/);
  assert.match(source, /\bversion=\{version\}/);
  assert.doesNotMatch(source, /\bSPINNER_VERSION_MAP\b/);
  for (const version of VERSIONS) {
    const implementation = readFileSync(new URL(`../../components/${version}/spinner.tsx`, import.meta.url), 'utf8');
    assert.match(implementation, /\bexport\s+(?:\{\s*Spinner\b|(?:const|function)\s+Spinner\b)/, version);
  }
});

test('gallery inherits the canonical supported order and accepts restricted showcase inventories', () => {
  const grid=readFileSync(new URL('../../../pages/showcases/_components/VersionGrid.tsx',import.meta.url),'utf8');
  const template=readFileSync(new URL('../../../pages/showcases/_components/ShowcaseTemplate.tsx',import.meta.url),'utf8');
  assert.match(grid,/import \{ VERSIONS, type Version \} from '@\/ui\/types\/common';/);
  assert.match(grid,/const ALL_VERSIONS = VERSIONS;/);
  assert.match(grid,/data-showcase-family=\{version\}/);
  assert.match(grid,/versions: readonly Version\[\]/);
  assert.match(template,/versions\?: readonly Version\[\]/);
  assert.match(template,/versions = ALL_VERSIONS/);
  assert.match(template,/versions=\{versions\}/);
  assert.ok(VERSIONS.includes('honey-comb') && VERSIONS.includes('raised'));
});

test('every NavigationMenu gallery family supplies the parts that the demo mounts', () => {
  const parts=['NavigationMenu','NavigationMenuList','NavigationMenuItem','NavigationMenuTrigger','NavigationMenuContent','NavigationMenuLink'];
  for(const version of VERSIONS){
    const source=readFileSync(new URL('../../components/'+version+'/navigation-menu.tsx',import.meta.url),'utf8');
    for(const part of parts){
      const direct=new RegExp('\\bexport\\s+(?:const|function|class)\\s+'+part+'\\b').test(source);
      const exported=[...source.matchAll(/\bexport\s*\{([^}]*)\}/g)].some(([,names])=>names.split(',').some(item=>item.trim().split(/\s+as\s+/).at(-1)===part));
      assert.ok(direct||exported,version+' missing showcase part '+part);
    }
  }
});
