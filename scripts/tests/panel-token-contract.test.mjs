import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
test('panel families only read declared or provider-generated family tokens', () => {
  const loader = read('src/ui/core/version-token-loader.ts');
  const block = loader.split('const prefixes: Record<KnownVersion, string> = {')[1].split('};')[0];
  const prefixes = [...block.matchAll(/(?:'([^']+)'|(\w+)):\s*'([^']+)'/g)].map(m => [m[1] || m[2], m[3]]);
  const generated = [...read('src/ui/core/variant-style-provider.tsx').matchAll(/\[prefixed\('([^']+)'\)\]/g)].map(m=>m[1]);
  const map = { background:'bg', 'text-primary':'text', 'text-secondary':'text-dim', 'text-muted':'text-dim' };
  const components = 'card alert badge item accordion progress skeleton spinner calendar aspect-ratio chart carousel table data-table sidebar collapsible scroll-area pagination breadcrumb'.split(' ');
  let count=0;
  assert.equal(prefixes.length,21);
  for (const [version,prefix] of prefixes) {
    const cfg = JSON.parse(read('src/ui/config/components/' + (version==='pill'?'angular-corner':version) + '.json'));
    const raw = cfg.theme ?? cfg.tokens?.colors ?? cfg;
    const known = new Set(Object.entries(raw).filter(([,v])=>typeof v==='string').map(([k])=>k.startsWith('--')?k:`--${prefix}-${map[k]??k}`));
    for(const alias of generated) known.add(`--${prefix}-${alias}`);
    for(const component of components) {
      const source=read(`src/ui/components/${version}/${component}.tsx`);
      for(const m of source.matchAll(new RegExp('(?:var)?\\((--'+prefix+'-[\\w-]+)','g'))) assert.ok(known.has(m[1]),`${version}/${component}: ${m[1]}`);
      count++;
    }
  }
  assert.equal(count,399);
});
