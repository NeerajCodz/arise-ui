import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
test('panel families only read declared or provider-generated family tokens', () => {
  const loader = read('src/ui/core/version-token-loader.ts');
  const block = loader.split('const prefixes: Record<KnownVersion, string> = {')[1].split('};')[0];
  const prefixes = [...block.matchAll(/(?:'([^']+)'|(\w+)):\s*'([^']+)'/g)].map(m => [m[1] || m[2], m[3]]);
  const provider = read('src/ui/core/variant-style-provider.tsx');
  const generated = [...provider.matchAll(/\[prefixed\('([^']+)'\)\]/g)].map(m=>m[1]);
  const tacticalDefaultCard = provider.match(/\nfunction tacticalDefaultCardColors\([\s\S]*?(?=\nfunction )/)?.[0];
  assert.ok(tacticalDefaultCard, 'Tactical default Card must declare its own provider aliases');
  assert.match(provider, /\.\.\.\(\s*tokenPrefix\s*===\s*'th'\s*\?\s*tacticalDefaultCardColors\([^)]*\)\s*:\s*\{\s*\}\s*\)/);
  assert.equal((provider.match(/\btacticalDefaultCardColors\s*\(/g) ?? []).length, 2, 'only the Tactical route may call its default Card provider');
  const tacticalAliases = [...new Set([...tacticalDefaultCard.matchAll(/^\s*'(--th-card-default-[\w-]+)':/gm)].map(m=>m[1]))];
  assert.deepEqual(tacticalAliases.sort(), ['--th-card-default-bracket', '--th-card-default-foreground', '--th-card-default-pip']);
  const map = { background:'bg', 'text-primary':'text', 'text-secondary':'text-dim', 'text-muted':'text-dim' };
  const components = 'card alert badge item accordion progress skeleton spinner calendar aspect-ratio chart carousel table data-table sidebar collapsible scroll-area pagination breadcrumb'.split(' ');
  let count=0;
  assert.equal(prefixes.length,21);
  for (const [version,prefix] of prefixes) {
    const cfg = JSON.parse(read('src/ui/config/components/' + (version==='pill'?'angular-corner':version) + '.json'));
    const raw = cfg.theme ?? cfg.tokens?.colors ?? cfg;
    const known = new Set(Object.entries(raw).filter(([,v])=>typeof v==='string').map(([k])=>k.startsWith('--')?k:`--${prefix}-${map[k]??k}`));
    for(const alias of generated) known.add(`--${prefix}-${alias}`);
    if (version === 'tactical-hud') for (const alias of tacticalAliases) known.add(alias);
    for(const component of components) {
      const source=read(`src/ui/components/${version}/${component}.tsx`);
      for(const m of source.matchAll(new RegExp('(?:var)?\\((--'+prefix+'-[\\w-]+)','g'))) assert.ok(known.has(m[1]),`${version}/${component}: ${m[1]}`);
      count++;
    }
  }
  assert.equal(count,399);
});

test('Matrix Card preserves two-level cell geometry, native border and guarded static decoration', () => {
  const card=read('src/ui/components/matrix-grid/card.tsx');
  assert.match(card,/border border-\[var\(--mg-border\)\] relative isolate overflow-hidden/);
  assert.equal((card.match(/linear-gradient\(to_(?:right|bottom),var\(--mg-grid-bright\)_0_1px/g)||[]).length,2);
  for(const offset of [20,40,60])
    assert.equal((card.match(new RegExp('var\\(--mg-grid\\)_'+offset+'px_'+(offset+1)+'px','g'))||[]).length,2);
  assert.match(card,/before:bg-\[size:80px_80px\]/);
  assert.match(card,/before:pointer-events-none before:opacity-\[\.08\] forced-colors:before:hidden/);
  assert.match(card,/before:z-\[-1\]/);
  for(const [actual,expected] of [['surface','surface'],['text','ink'],['grid','grid'],['grid-bright','grid-bright']])
    assert.ok(card.includes('style(--mg-'+actual+':_var(--arise-matrix-lattice-'+expected+'))'));
  assert.match(card,/verifiedVariants.has\(props.variant\)/);
  assert.match(card,/createVariantCssVariables\(props.variant, 'matrix-grid'\)/);
  assert.doesNotMatch(card,/clipPath\s*:|clipPath=|cyber-shape-frame/);
});
