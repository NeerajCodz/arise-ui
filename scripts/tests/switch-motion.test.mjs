import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('the public Switch consumes animated at the real native host and does not mark caller-owned asChild surfaces', () => {
  const source = read('src/ui/handlers/switch.tsx');
  assert.match(source,/animated\s*=\s*true/);
  assert.match(source,/data-arise-switch-motion=\{asChild \? undefined : animated \? 'auto' : 'static'\}/);
  assert.doesNotMatch(source,/animated=\{animated\}/);
});

test('only the public built-in track and direct thumb stop for explicit static/reduced/forced, retaining normal family cadence', () => {
  const css = read('src/ui/styles/switch-motion.css').replace(/\/\*[\s\S]*?\*\//g,'');
  assert.match(css,/\[data-arise-switch-motion="static"\]\.transition-colors,\s*\[data-arise-switch-motion="static"\] > \[data-state\]\.transition-transform\s*\{\s*transition:\s*none;/s);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\), \(forced-colors: active\)\s*\{\s*\[data-arise-switch-motion\]\.transition-colors,\s*\[data-arise-switch-motion\] > \[data-state\]\.transition-transform\s*\{\s*transition:\s*none;/s);
  assert.doesNotMatch(css,/!important|\btransform:|\btranslate:|width:|height:|background:|color:|outline:|box-shadow:|animation:/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/switch-motion.css";').length,2);
});


test('the actual SDK Switch remains Default-only; its direct native source has the same scoped marker', () => {
  assert.match(read('src/ui/index.ts'),/export \{ Switch \} from '\.\/components\/default\/switch';/);
  assert.match(read('packages/registry/src/catalog.ts'),/entry\('switch'.*sourceKind: 'default-only', sourcePath: 'src\/ui\/components\/default\/switch.tsx', sourceVersions: \['default'\], showcaseSource: 'alternate-handler' \}/);
  const source=read('src/ui/components/default/switch.tsx');
  assert.match(source,/animated\?: boolean/);
  assert.match(source,/animated = true/);
  assert.match(source,/data-arise-switch-motion=\{asChild \? undefined : animated \? 'auto' : 'static'\}\s*\{\.\.\.props\}/);
});
