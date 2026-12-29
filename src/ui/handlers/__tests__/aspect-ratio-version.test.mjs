import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

const aspect = await import('../aspect-ratio-version.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/aspect-ratio-version.ts')) return undefined;
  throw error;
});
const source = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');

test('AspectRatio source inventory is the exact immutable canonical 21-family set with actual named targets', () => {
  assert.ok(aspect, 'missing AspectRatio source-family contract');
  const inventory = aspect.ASPECT_RATIO_SOURCE_VERSIONS;
  assert.deepEqual(inventory, VERSIONS);
  assert.equal(inventory.length, 21);
  assert.ok(Object.isFrozen(inventory));
  for (const family of inventory) {
    const code = source(`../../components/${family}/aspect-ratio.tsx`);
    const names = new Set([...code.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g)].map(match => match[1]));
    for (const match of code.matchAll(/export\s*\{([^}]+)\}/g)) {
      for (const member of match[1].split(',')) names.add(member.trim().split(/\s+as\s+/).at(-1));
    }
    assert.ok(names.has('AspectRatio'), `${family}: missing named source target`);
  }
});

test('public AspectRatio version type is open canonical Version, with historical config remaining only five real records', () => {
  const types = source('../../types/components/data-display.ts');
  assert.match(types, /export type AspectRatioVersion = Version;/);
  const configured = types.match(/export type AspectRatioConfiguredVersion = ([^;]+);/);
  assert.ok(configured);
  assert.deepEqual([...configured[1].matchAll(/'([^']+)'/g)].map(match => match[1]), [
    'angular-corner', 'holo-frame', 'data-panel', 'circuit-board', 'neon',
  ]);
  for (const oldName of ['angular-corner', 'holo-frame', 'data-panel', 'circuit-board', 'neon']) {
    assert.ok(VERSIONS.includes(oldName), `${oldName} is an actual canonical family, not an alias`);
  }
  assert.match(types, /ASPECT_RATIO_VERSION_CONFIGS: Record<AspectRatioConfiguredVersion, AspectRatioVersionConfig>/);
  const props = types.match(/export interface AspectRatioProps\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.match(props ?? '', /version\?: AspectRatioVersion;/);
  assert.match(props ?? '', /ratio\?: number;/); // no unrelated ratio API expansion
});

test('public handler retains its direct version forwarding and showcase uses the exact canonical list', () => {
  const handler = source('../aspect-ratio.tsx');
  assert.match(handler, /componentName: 'aspect-ratio',\s*exportName: 'AspectRatio'/);
  assert.match(handler, /version=\{version\}/);
  const gallery = source('../../../pages/showcases/data-display/AspectRatioShowcase.tsx');
  assert.match(gallery, /import \{ ASPECT_RATIO_SOURCE_VERSIONS \} from '@\/ui\/handlers\/aspect-ratio-version';/);
  assert.match(gallery, /versions=\{\[\.\.\.ASPECT_RATIO_SOURCE_VERSIONS\]\}/);
  assert.match(gallery, /version=\{version\}/);
  assert.doesNotMatch(gallery, /ASPECT_RATIO_VERSION_MAP/);
  assert.match(source('../../index.ts'), /export \{ ASPECT_RATIO_SOURCE_VERSIONS \} from '.\/handlers\/aspect-ratio-version';/);
});
