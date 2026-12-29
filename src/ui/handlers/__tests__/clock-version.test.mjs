import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

const clock = await import('../clock-version.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/clock-version.ts')) return undefined;
  throw error;
});
const source = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');

test('clock source inventory uses the canonical immutable family set and retains every actual named target', () => {
  assert.ok(clock, 'missing pure clock version contract');
  assert.deepEqual(clock.CLOCK_SOURCE_VERSIONS, VERSIONS);
  assert.equal(clock.CLOCK_SOURCE_VERSIONS.length, 21);
  assert.ok(clock.CLOCK_SOURCE_VERSIONS.includes('honey-comb'));
  assert.ok(clock.CLOCK_SOURCE_VERSIONS.includes('raised'));
  assert.ok(Object.isFrozen(clock.CLOCK_SOURCE_VERSIONS));
  for (const family of VERSIONS) {
    for (const [slug, exported] of [['analog-clock', 'AnalogClock'], ['digital-clock', 'DigitalClock']]) {
      const code = source(`../../components/${family}/${slug}.tsx`);
      const names = new Set([...code.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g)].map(match => match[1]));
      for (const match of code.matchAll(/export\s*\{([^}]+)\}/g)) {
        for (const entry of match[1].split(',')) names.add(entry.trim().split(/\s+as\s+/).at(-1));
      }
      assert.ok(names.has(exported), `${family}/${slug}: named source missing`);
    }
  }
});

test('canonical explicit and inherited clock versions never change family names', () => {
  assert.ok(clock, 'missing pure clock version contract');
  for (const version of VERSIONS) {
    assert.equal(clock.resolveClockVersion(version, 'default'), version);
    assert.equal(clock.resolveClockVersion(undefined, version), version);
  }
  assert.equal(clock.resolveClockVersion('honey-comb', 'technical'), 'honey-comb');
  assert.equal(clock.resolveClockVersion(undefined, undefined), 'default');
  assert.equal(clock.resolveClockVersion(undefined, ''), 'default');
  assert.equal(clock.resolveClockVersion('', 'default'), '');
});

test('legacy minimal and technical stay compatible as default fallback, not advertised source families', () => {
  assert.ok(clock, 'missing pure clock version contract');
  for (const legacy of ['minimal', 'technical']) {
    assert.equal(clock.resolveClockVersion(legacy, 'neon'), 'default');
    assert.equal(clock.resolveClockVersion(undefined, legacy), 'default');
    assert.ok(!clock.CLOCK_SOURCE_VERSIONS.includes(legacy));
    for (const slug of ['analog-clock', 'digital-clock']) assert.equal(existsSync(new URL(`../../components/${legacy}/${slug}.tsx`, import.meta.url)), false);
  }
  // Open Version remains accepted. The generic loader owns missing custom IDs.
  assert.equal(clock.resolveClockVersion('custom-clock', 'default'), 'custom-clock');
});

test('public clock handler and showcase boundaries use canonical selection instead of obsolete alias tables', () => {
  const props = source('../../types/components/data-display.ts');
  for (const [slug, exported] of [['analog-clock', 'AnalogClock'], ['digital-clock', 'DigitalClock']]) {
    const signature = props.match(new RegExp(`export interface ${exported}Props[^\\{]+\\{([^}]+)\\}`))?.[1];
    assert.match(signature ?? '', /version\?: Version;/);
    const handler = source(`../${slug}.tsx`);
    assert.match(handler, /const \{ version: inheritedVersion \} = useVersion\(\);/);
    assert.match(handler, /version=\{resolveClockVersion\(version, inheritedVersion\)\}/);
    const gallery = source(`../../../pages/showcases/data-display/${exported}Showcase.tsx`);
    assert.match(gallery, /version=\{version\}/);
    assert.doesNotMatch(gallery, /CLOCK_VERSION_MAP/);
    assert.doesNotMatch(gallery, /size=\{[^}]*as any\}/);
  }
  assert.match(source('../../index.ts'), /export \{ CLOCK_SOURCE_VERSIONS \} from '.\/handlers\/clock-version';/);
});


test('both clock showcases explicitly supply all canonical source families rather than the older grid default', () => {
  for (const exported of ['AnalogClock', 'DigitalClock']) {
    const gallery = source(`../../../pages/showcases/data-display/${exported}Showcase.tsx`);
    assert.match(gallery, /import \{ CLOCK_SOURCE_VERSIONS \} from '@\/ui\/handlers\/clock-version';/);
    assert.match(gallery, /versions=\{\[\.\.\.CLOCK_SOURCE_VERSIONS\]\}/);
  }
});
