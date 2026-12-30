import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL(`../../../${name}`, import.meta.url), 'utf8');
const source = read('src/ui/components/quantum-gate/button.tsx');
const palette = JSON.parse(read('src/ui/config/components/quantum-gate.json')).theme;

function rgb(key) {
  const [h, saturation, light] = palette[key].replaceAll('%', '').split(/\s+/).map(Number);
  const s = saturation / 100, l = light / 100;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map(n => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
}

function luminance([r, g, b]) {
  const f = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + .05) / (low + .05);
}

test('QuantumGate inverse and link labels use readable existing inks with effects absent', () => {
  const inverse = source.match(/inverse: '[^']+'/)[0];
  const link = source.match(/link: '[^']+'/)[0];
  assert.match(inverse, /text-\(--qg-fold-light\)/);
  assert.match(link, /text-\(--qg-iris-2\)/);
  const base = rgb('--qg-bg'), iris = rgb('--qg-iris-1');
  for (const opacity of [.3, .4]) {
    const composite = base.map((x, i) => x * (1 - opacity) + iris[i] * opacity);
    assert.ok(contrast(rgb('--qg-fold-light'), composite) >= 4.5);
  }
  assert.ok(contrast(rgb('--qg-iris-2'), base) >= 4.5);
});

// The selected iris is a solid family paint, not the bright document accent.
// Resolve the classes from real lazy SSR hosts using the same locked Tailwind
// compiler that generates the SDK CSS, rather than comparing arbitrary tokens.
test('Quantum selected checkbox, tab and gallery toggle ink contrasts against its actual compiled solid fill', { timeout: 60000 }, async () => {
  const { createElement: h } = await import('react');
  const { renderToPipeableStream } = await import('react-dom/server');
  const { compile } = await import('tailwindcss');
  const { register } = await import('tsx/esm/api');
  const loader = register({ namespace: 'arise-quantum-selected-ink' });
  try {
    const entry = read('src/ui/index.ts');
    assert.match(entry, /export \{ default as Checkbox \} from '\.\/handlers\/checkbox'/);
    assert.match(entry, /export \{ default as Tabs \} from '\.\/handlers\/tabs'/);
    const { default: Checkbox } = await loader.import('../../../src/ui/handlers/checkbox.tsx', import.meta.url);
    const { default: Tabs } = await loader.import('../../../src/ui/handlers/tabs.tsx', import.meta.url);
    const { Toggle } = await loader.import('../../../src/ui/handlers/toggle.tsx', import.meta.url);
    const { ToggleGroup, ToggleGroupItem } = await loader.import('../../../src/ui/handlers/toggle-group.tsx', import.meta.url);
    const { getVersionCssVariables } = await loader.import('../../../src/ui/core/version-token-loader.ts', import.meta.url);
    const { renderPipeableToString } = await loader.import('../../../src/ui/core/__tests__/render-pipeable.ts', import.meta.url);
    const version = 'quantum-gate';
    const checkbox = (uiType, id, props = {}) => h(Checkbox, {version, uiType, effects:'off', id, 'aria-label':id, defaultChecked:true, ...props});
    const markup = await renderPipeableToString(h('div', null,
      ...['default','solid','outline'].map(type => checkbox(type,'checkbox-'+type)),
      checkbox('tinted','checkbox-fallback'),
      checkbox('default','checkbox-off',{defaultChecked:false}),
      checkbox('neutral','checkbox-neutral'),
      checkbox('default','checkbox-caller',{className:'data-[state=checked]:text-(--qg-custom-ink)',style:{'--qg-custom-ink':'#fff'}}),
      h(Tabs,{version,defaultValue:'a',effects:'off'},h(Tabs.List,null,
        h(Tabs.Trigger,{value:'a',id:'tab-on'},'Selected tab'),
        h(Tabs.Trigger,{value:'b',id:'tab-off'},'Other tab'))),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,null,
        h(Tabs.Trigger,{value:'a',asChild:true,className:'data-[state=active]:text-[var(--qg-custom-ink)]'},h('button',{id:'tab-caller',style:{'--qg-custom-ink':'#fff'}},'Caller tab')))),
      h(Toggle,{version,defaultPressed:true,id:'toggle-on',size:'default',effects:'off'},'Selected toggle'),
      h(Toggle,{version,defaultPressed:false,id:'toggle-off',size:'default'},'Other toggle'),
      h(Toggle,{version,defaultPressed:true,size:'default',asChild:true,className:'data-[state=on]:text-[var(--qg-custom-ink)]'},h('button',{id:'toggle-caller',style:{'--qg-custom-ink':'#fff'}},'Caller toggle')),
      checkbox('default','checkbox-explicit',{className:'data-[state=checked]:text-(--qg-custom-ink)!',style:{'--qg-custom-ink':'#fff'}}),
      checkbox('default','checkbox-inline',{style:{color:'#abcdef'}}),
      // Formerly losing lexical order is now an intentional caller override:
      // the user may explicitly opt out of the accessible default ink.
      checkbox('default','checkbox-prior-loser',{className:'data-[state=checked]:text-(--aaa-ink)',style:{'--aaa-ink':'#000'}}),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,null,
        h(Tabs.Trigger,{value:'a',id:'tab-prior-loser-literal',className:'data-[state=active]:text-[#000]'},'Caller tab'))),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,null,
        h(Tabs.Trigger,{value:'a',id:'tab-prior-loser-variable',className:'data-[state=active]:text-[var(--aaa-ink)]',style:{'--aaa-ink':'#000'}},'Caller tab'))),
      h(Toggle,{version,defaultPressed:true,size:'default',id:'toggle-prior-loser-literal',className:'data-[state=on]:text-[#000]'},'Caller toggle'),
      h(Toggle,{version,defaultPressed:true,size:'default',id:'toggle-prior-loser-variable',className:'data-[state=on]:text-[var(--aaa-ink)]',style:{'--aaa-ink':'#000'}},'Caller toggle'),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,null,
        h(Tabs.Trigger,{value:'a',asChild:true},h('button',{id:'tab-child-caller',className:'data-[state=active]:text-[var(--qg-custom-ink)]',style:{'--qg-custom-ink':'#fff',color:'#abcdef'}},'Child tab')))),
      h(Toggle,{version,defaultPressed:true,size:'default',asChild:true},h('button',{id:'toggle-child-caller',className:'data-[state=on]:text-[var(--qg-custom-ink)]',style:{'--qg-custom-ink':'#fff',color:'#abcdef'}},'Child toggle')),
      h(ToggleGroup,{version,type:'multiple',defaultValue:['a','caller','child','literal','variable'],size:'default'},
        h(ToggleGroupItem,{value:'a',id:'group-on'},'Selected group item'),
        h(ToggleGroupItem,{value:'b',id:'group-off'},'Other group item'),
        h(ToggleGroupItem,{value:'caller',id:'group-caller',className:'data-[state=on]:text-[var(--qg-custom-ink)]',style:{'--qg-custom-ink':'#fff'}},'Caller group item'),
        h(ToggleGroupItem,{value:'child',asChild:true},h('button',{id:'group-child-caller',className:'data-[state=on]:text-[var(--qg-custom-ink)]',style:{'--qg-custom-ink':'#fff',color:'#abcdef'}},'Child group item')),
        h(ToggleGroupItem,{value:'literal',id:'group-prior-loser-literal',className:'data-[state=on]:text-[#000]'},'Caller group item'),
        h(ToggleGroupItem,{value:'variable',id:'group-prior-loser-variable',className:'data-[state=on]:text-[var(--aaa-ink)]',style:{'--aaa-ink':'#000'}},'Caller group item'))
    ),renderToPipeableStream,15000,'Quantum selected ink SSR timed out');
    assert.doesNotMatch(markup,/Failed to load/);
    const button = id => {
      const tags = [...markup.matchAll(/<button\b[^>]*>/g)].map(match => match[0]).filter(tag => tag.includes(`id="${id}"`));
      assert.equal(tags.length,1,id+' renders exactly one native button');
      return tags[0];
    };
    const classes = id => button(id).match(/class="([^"]+)"/)[1].split(/\s+/);
    const vars = getVersionCssVariables(version);
    const colorRule = (css,selector,property) => {
      // Tailwind's unminified compilation nests data/hover selectors inside
      // one utility rule; only accept an opaque var() declaration for paint.
      const rules = css.split(/\n(?=\.)/).filter(rule => rule.includes(selector));
      const matches = rules.flatMap(rule => [...rule.matchAll(new RegExp(`^\\s+${property}: var\\((--[^)]+)\\);$`,'gm'))]);
      assert.equal(matches.length,1,selector+' '+property+' in '+css);
      return matches[0][1];
    };
    const cases = [
      ...['default','solid','outline','fallback'].map(type => ['checkbox-'+type,'checked','aria-checked="true"',3]),
      ['tab-on','active','aria-selected="true"',4.5],
      ['toggle-on','on','aria-pressed="true"',4.5],
      ['group-on','on','aria-pressed="true"',4.5],
    ];
    for(const [id,state,aria,minimum] of cases) {
      const tag=button(id);
      assert.ok(tag.includes(`data-state="${state}"`) && tag.includes(aria),tag);
      assert.match(tag,/type="button"/);
      const compiled=(await compile('@tailwind utilities;')).build(classes(id));
      const selector=`&[data-state="${state}"]`;
      const fill=colorRule(compiled,selector,'background-color');
      const ink=colorRule(compiled,selector,'color');
      assert.equal(fill,'--qg-iris-1',id+' keeps the actual iris fill');
      assert.match(vars[fill],/^hsl\(/);
      assert.match(vars[ink],/^hsl\(/);
      const ratio=contrast(rgb(fill),rgb(ink));
      assert.ok(ratio>=minimum,`${id}: ${ink} on ${fill} = ${ratio.toFixed(2)}:1, required ${minimum}:1`);
      assert.equal(ink,'--qg-iris-1-foreground',id+' uses paired iris ink, not the document palette');
      if(state==='on') {
        // On and hover have equal class+pseudo/attribute specificity. The
        // locked compiler emits selected data-state after hover, for both
        // paint declarations. There must be no competing active paint.
        assert.equal(colorRule(compiled,'&:hover','background-color'),'--qg-surface');
        assert.equal(colorRule(compiled,'&:hover','color'),'--text-primary');
        assert.ok(compiled.lastIndexOf(selector)>compiled.lastIndexOf('&:hover'),id+' selected paint wins hover');
        const activeRules=compiled.split(/\n(?=\.)/).filter(rule=>rule.includes('&:active {'));
        assert.ok(activeRules.every(rule=>!/^\s+(?:background-color|color):/m.test(rule)),id+' no conflicting active paint');
      }
      if(state==='on'||state==='active') assert.ok(classes(id).includes('arise-forced-focus'),id+' retains forced-colors focus fallback');
    }
    for(const [id,state,aria] of [['checkbox-off','unchecked','aria-checked="false"'],['tab-off','inactive','aria-selected="false"'],['toggle-off','off','aria-pressed="false"'],['group-off','off','aria-pressed="false"']]) {
      assert.ok(button(id).includes(`data-state="${state}"`) && button(id).includes(aria),id+' retains unselected semantics');
    }
    // The checked neutral variant has a different selected fill, so it must
    // not inherit the purple iris's selected ink.
    const neutral=(await compile('@tailwind utilities;')).build(classes('checkbox-neutral'));
    assert.equal(colorRule(neutral,'&[data-state="checked"]','background-color'),'--text-secondary');
    assert.equal(colorRule(neutral,'&[data-state="checked"]','color'),'--qg-bg');
    for(const [id,state] of [['checkbox-caller','checked'],['tab-caller','active'],['toggle-caller','on'],['group-caller','on'],['tab-child-caller','active'],['toggle-child-caller','on'],['group-child-caller','on']]) {
      const css=(await compile('@tailwind utilities;')).build(classes(id));
      const selector=`&[data-state="${state}"]`;
      const callerClass=classes(id).find(cls=>cls.endsWith('--qg-custom-ink)')||cls.endsWith('--qg-custom-ink)]'));
      assert.ok(callerClass,id+' preserves ordinary caller class');
      const historical=callerClass.replace('--qg-custom-ink','--qg-bg');
      const oldCss=(await compile('@tailwind utilities;')).build([historical,callerClass]);
      assert.ok(oldCss.indexOf('color: var(--qg-bg);')<oldCss.indexOf('color: var(--qg-custom-ink);'),id+' ordinary caller historically won');
      const winning=css.split(/\n(?=\.)/).filter(rule=>rule.includes(selector))
        .flatMap(rule=>[...rule.matchAll(/^\s+color: var\((--[^)]+)\);$/gm)]).at(-1)?.[1];
      assert.equal(winning,'--qg-custom-ink',id+' preserves the historical ordinary caller winner');
      assert.match(button(id),/style="--qg-custom-ink:#fff/);
    }
    // A matching user-selected foreground is authoritative even when it
    // formerly lost by lexical ordering. Prove both the historical loser
    // and the new actual compiled host winner, not just a mock merge result.
    for(const [id,state,utility,paint,aria] of [
      ['checkbox-prior-loser','checked','text-(--aaa-ink)','var(--aaa-ink)','aria-checked="true"'],
      ['tab-prior-loser-literal','active','text-[#000]','#000','aria-selected="true"'],
      ['tab-prior-loser-variable','active','text-[var(--aaa-ink)]','var(--aaa-ink)','aria-selected="true"'],
      ['toggle-prior-loser-literal','on','text-[#000]','#000','aria-pressed="true"'],
      ['toggle-prior-loser-variable','on','text-[var(--aaa-ink)]','var(--aaa-ink)','aria-pressed="true"'],
      ['group-prior-loser-literal','on','text-[#000]','#000','aria-pressed="true"'],
      ['group-prior-loser-variable','on','text-[var(--aaa-ink)]','var(--aaa-ink)','aria-pressed="true"'],
    ]) {
      const selector=`&[data-state="${state}"]`;
      const caller=`data-[state=${state}]:${utility}`;
      const previous=`data-[state=${state}]:${state==='checked'?'text-(--qg-bg)':'text-[var(--qg-bg)]'}`;
      const selectedPaints=css=>css.split(/\n(?=\.)/).filter(rule=>rule.includes(selector))
        .flatMap(rule=>[...rule.matchAll(/^\s+color: ([^;]+);$/gm)]).map(match=>match[1]);
      const oldCss=(await compile('@tailwind utilities;')).build([previous,caller]);
      assert.deepEqual(selectedPaints(oldCss),[paint,'var(--qg-bg)'],id+' explicit caller formerly lost');
      assert.ok(button(id).includes(`data-state="${state}"`)&&button(id).includes(aria),id+' native selected semantics');
      assert.ok(classes(id).includes(caller),id+' exact matching caller utility preserved');
      const css=(await compile('@tailwind utilities;')).build(classes(id));
      assert.deepEqual(selectedPaints(css),[paint],id+' explicit caller intentionally replaces the default ink');
      assert.equal(colorRule(css,selector,'background-color'),'--qg-iris-1',id+' override changes ink only');
      if(paint==='var(--aaa-ink)')assert.match(button(id),/style="--aaa-ink:#000/);
    }
    const explicit=(await compile('@tailwind utilities;')).build(classes('checkbox-explicit'));
    assert.match(explicit,/color: var\(--qg-custom-ink\) !important;/,'explicit caller important ink stays authoritative');
    for(const id of ['checkbox-inline','tab-child-caller','toggle-child-caller','group-child-caller']) assert.match(button(id),/color:#abcdef/,'actual host inline color preserved: '+id);
  } finally { await loader.unregister(); }
});

test('packed Quantum iris witness rejects missing native state, unrelated ink, translucency and historical low contrast', async () => {
  const { assertQuantumIrisPaint } = await import('../../../scripts/quantum-selection-browser-contract.mjs');
  const iris=[102,0,255,255],white=[255,255,255,255],oldDark=[6,5,16,255];
  const good={tag:'BUTTON',type:'button',ref:'BUTTON',role:'checkbox',state:'checked',checked:'true',
    focused:true,focusVisible:true,forced:false,opacity:'1',background:iris,fillToken:iris,ink:white,inkToken:white,
    indicator:{stroke:white,opacity:'1',strokeOpacity:'1'}};
  assert.ok(assertQuantumIrisPaint(good,'checkbox',{focused:true,focusVisible:true})>=3);
  for(const bad of [
    {...good,ref:undefined},{...good,checked:'false'},{...good,focused:false},
    {...good,inkToken:oldDark,ink:oldDark,indicator:{...good.indicator,stroke:oldDark}},
    {...good,background:[0,0,0,255]},
    {...good,indicator:{...good.indicator,stroke:[230,230,230,255]}},
    {...good,indicator:{...good.indicator,strokeOpacity:'.5'}},
    {...good,inkToken:[255,255,255,180],ink:[255,255,255,180]},
  ]) assert.throws(()=>assertQuantumIrisPaint(bad,'checkbox',{focused:true,focusVisible:true}));
  const tab={...good,role:'tab',state:'active',selected:'true',hover:true,active:true,indicator:null};
  assert.ok(assertQuantumIrisPaint(tab,'tab',{hover:true,active:true})>=4.5);
  assert.throws(()=>assertQuantumIrisPaint({...tab,ink:[0,0,0,255],inkToken:[0,0,0,255]},'tab'));
  assert.throws(()=>assertQuantumIrisPaint({...tab,active:false},'tab',{hover:true,active:true}));
});

test('public Quantum tabs retain native full labels with wrapping, auto-height layout and caller sizing choices', { timeout: 60000 }, async () => {
  const { createElement:h } = await import('react');
  const { renderToPipeableStream } = await import('react-dom/server');
  const { compile } = await import('tailwindcss');
  const { register } = await import('tsx/esm/api');
  const loader=register({namespace:'arise-quantum-responsive-tabs'});
  try {
    assert.match(read('src/ui/index.ts'),/export \{ default as Tabs \} from '\.\/handlers\/tabs'/);
    const { default:Tabs }=await loader.import('../../../src/ui/handlers/tabs.tsx',import.meta.url);
    const { renderPipeableToString }=await loader.import('../../../src/ui/core/__tests__/render-pipeable.ts',import.meta.url);
    const version='quantum-gate';
    const tab=(id,value,label,props={})=>h(Tabs.Trigger,{id,value,...props},label);
    const markup=await renderPipeableToString(h('div',null,
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,{id:'responsive-list','aria-label':'Quantum options'},
        tab('responsive-first','a','First option'),tab('responsive-second','b','Second option'),
        tab('responsive-long','c','AnUnbrokenQuantumLabelLongerThanItsContainer'))),
      h(Tabs,{version,defaultValue:'a',orientation:'vertical'},h(Tabs.List,{id:'vertical-list'},tab('vertical-active','a','Vertical selection'))),
      h(Tabs,{version,defaultValue:'a',activationMode:'manual'},h(Tabs.List,{asChild:true,onFocus:()=>{}},
        h('section',{id:'manual-native-list',onFocus:()=>{}},tab('manual-native-selected','a','Selected manual'),
          tab('manual-native-disabled','disabled','Disabled manual',{disabled:true}),tab('manual-native-other','b','Other manual')))),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,{id:'caller-list',className:'h-8 flex-nowrap max-w-none min-w-fit'},
        tab('caller-tab','a','Caller label',{className:'whitespace-nowrap wrap-normal max-w-none min-w-fit'}))),
      ...[
        ['responsive-height-list','sm:h-8'],
        ['state-height-list','data-[orientation=horizontal]:h-8'],
        ['important-height-list','sm:h-8!'],
      ].map(([id,className])=>h(Tabs,{version,defaultValue:'a'},h(Tabs.List,{id,className},tab(id+'-tab','a','Explicit height caller')))),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,{asChild:true},h('div',{id:'slotted-height-list',className:'data-[orientation=horizontal]:h-8'},tab('slotted-height-tab','a','Slotted height caller')))),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,{id:'inline-list',style:{height:'32px'}},tab('inline-tab','a','Inline caller'))),
      h(Tabs,{version,defaultValue:'a'},h(Tabs.List,{asChild:true},h('div',{id:'slotted-list',style:{height:'32px'},className:'flex-nowrap'},
        h(Tabs.Trigger,{value:'a',asChild:true},h('button',{id:'slotted-tab',className:'whitespace-nowrap wrap-normal'},'Slotted label')))))
    ),renderToPipeableStream,15000,'Quantum responsive tabs SSR timed out');
    assert.doesNotMatch(markup,/Failed to load/);
    const tag=id=>{
      const matches=[...markup.matchAll(/<\w+\b[^>]*>/g)].map(m=>m[0]).filter(t=>t.includes(`id="${id}"`));
      assert.equal(matches.length,1,id+' native SSR host');return matches[0];
    };
    // React escapes the nesting ampersand in serialized attributes; compile
    // the actual DOM class tokens a browser decodes, not the HTML entity.
    const classes=id=>tag(id).match(/class="([^"]+)"/)[1].replaceAll('&amp;','&').split(/\s+/);
    const defaultTheme=readFileSync(new URL(import.meta.resolve('tailwindcss/theme.css')),'utf8');
    const compileHost=async id=>(await compile(defaultTheme+'\n@tailwind utilities;')).build(classes(id));
    const rule=(css,name,value,where=false)=>{
      const matching=css.split(/\n(?=\.)/).filter(block=>block.includes(`${name}: ${value};`));
      assert.ok(matching.some(block=>block.includes(':where(&)')===where),`${name}: ${value} ${where?'as low-specificity default':'as ordinary caller utility'}`);
    };
    assert.match(tag('responsive-list'),/role="tablist"/);
    assert.match(tag('responsive-list'),/aria-orientation="horizontal"/);
    assert.match(tag('vertical-list'),/aria-orientation="vertical"/);
    assert.match(tag('manual-native-list'),/^<section\b/);assert.match(tag('manual-native-list'),/role="tablist"/);
    assert.match(tag('manual-native-selected'),/aria-selected="true"/);assert.match(tag('manual-native-other'),/aria-selected="false"/);
    assert.match(tag('manual-native-disabled'),/\bdisabled=""/);assert.match(tag('manual-native-disabled'),/data-disabled=""/);
    for(const id of ['manual-native-selected','manual-native-disabled','manual-native-other']) {
      assert.match(tag(id),/^<button\b/);assert.match(tag(id),/role="tab"/);assert.match(tag(id),/data-radix-collection-item=""/);
    }
    assert.match(tag('responsive-first'),/aria-selected="true"/);
    assert.match(tag('responsive-second'),/aria-selected="false"/);
    for(const id of ['responsive-first','responsive-second','responsive-long','vertical-active']) {
      assert.match(tag(id),/^<button\b/);assert.match(tag(id),/role="tab"/);assert.match(tag(id),/type="button"/);
      assert.ok(classes(id).includes('arise-forced-focus'));
      assert.ok(classes(id).includes('data-[state=active]:bg-[var(--qg-iris-1)]'));
      assert.ok(classes(id).includes('data-[state=active]:text-[var(--qg-iris-1-foreground)]'));
      const css=await compileHost(id);
      rule(css,'min-width','calc(var(--spacing) * 0)',true);rule(css,'max-width','100%',true);
      rule(css,'white-space','normal',true);rule(css,'overflow-wrap','anywhere',true);
      assert.doesNotMatch(css,/overflow:\s*(?:hidden|clip)|text-overflow:\s*ellipsis/);
      assert.ok(!classes(id).includes('whitespace-nowrap'),id+' default must allow full wrapping');
    }
    assert.match(markup,/>First option<\/button>/);assert.match(markup,/>Second option<\/button>/);
    assert.match(markup,/>AnUnbrokenQuantumLabelLongerThanItsContainer<\/button>/);
    // Explicit scoped height declarations were still constrained by the old
    // independent min-h-12 even though their CSS height and native orientation
    // were correct. Verify actual SSR classes and the locked generated rules.
    for(const [id,utility,condition,important] of [
      ['responsive-height-list','sm:h-8','@media (width >= 40rem)',false],
      ['state-height-list','data-[orientation=horizontal]:h-8','&[data-orientation="horizontal"]',false],
      ['important-height-list','sm:h-8!','@media (width >= 40rem)',true],
      ['slotted-height-list','data-[orientation=horizontal]:h-8','&[data-orientation="horizontal"]',false],
    ]) {
      assert.match(tag(id),/role="tablist"/);assert.match(tag(id),/data-orientation="horizontal"/);
      assert.ok(classes(id).includes(utility),id+' preserves caller height class');
      const css=await compileHost(id);
      rule(css,'height',important?'calc(var(--spacing) * 8) !important':'calc(var(--spacing) * 8)');
      assert.ok(css.includes(condition),id+' retains actual width/state condition');
      assert.doesNotMatch(css,/\bmin-height:/,id+' scoped caller height must not be constrained by a separate minimum');
    }
    const list=await compileHost('responsive-list');
    rule(list,'display','inline-flex');rule(list,'flex-wrap','wrap',true);
    rule(list,'min-width','calc(var(--spacing) * 0)',true);rule(list,'max-width','100%',true);
    rule(list,'height','auto',true);rule(list,'padding-inline','calc(var(--spacing) * 1)',true);rule(list,'padding-block','5px',true);
    rule(list,'border-width','1px');assert.doesNotMatch(list,/\bmin-height:/,'natural auto-sized list has no independent minimum');
    assert.ok(!classes('responsive-list').includes('h-12'),'single-line height is intrinsic, never fixed');
    const trigger=await compileHost('responsive-first');
    assert.match(trigger,/--spacing: 0\.25rem;/);assert.match(trigger,/--text-sm: 0\.875rem;/);
    assert.match(trigger,/--text-sm--line-height: calc\(1\.25 \/ 0\.875\);/);
    rule(trigger,'line-height','var(--tw-leading, var(--text-sm--line-height))');rule(trigger,'padding-block','calc(var(--spacing) * 2)');
    // At the fixture's default 16px rem, actual compiled geometry is
    // 20px line height + 16px trigger padding + 10px list padding + 2px border.
    assert.equal(1.25*16 + 2*2*.25*16 + 2*5 + 2*1,48);
    assert.doesNotMatch(list,/overflow:\s*(?:hidden|clip)/);
    const caller=await compileHost('caller-list');
    for(const [name,value] of [['height','calc(var(--spacing) * 8)'],['flex-wrap','nowrap'],['max-width','none'],['min-width','fit-content']])rule(caller,name,value);
    assert.doesNotMatch(caller,/\bmin-height:/,'explicit base height may shrink below natural 48px');
    const callerTab=await compileHost('caller-tab');
    for(const [name,value] of [['white-space','nowrap'],['overflow-wrap','normal'],['max-width','none'],['min-width','fit-content']])rule(callerTab,name,value);
    for(const id of ['inline-list','slotted-list']) {
      assert.match(tag(id),/style="[^"]*\bheight:32px(?:;|")/);
      assert.doesNotMatch(await compileHost(id),/\bmin-height:/,id+' honors inline caller height');
      assert.match(tag(id),/role="tablist"/);
    }
    const slotted=await compileHost('slotted-tab');
    rule(slotted,'white-space','nowrap');rule(slotted,'overflow-wrap','normal');
    assert.match(tag('slotted-tab'),/^<button\b/);assert.match(tag('slotted-tab'),/role="tab"/);
  } finally { await loader.unregister(); }
});

test('actual Quantum layout witness accepts a wrapped row and rejects clipping or altered native labels', async () => {
  const { assertQuantumTabsLayout }=await import('../../../scripts/quantum-selection-browser-contract.mjs');
  const element=(id,left,right,top,bottom)=>({id,left,right,top,bottom,height:bottom-top,clientWidth:right-left-2,
    scrollWidth:right-left-2,clientHeight:bottom-top-2,scrollHeight:bottom-top-2,overflowX:'visible',overflowY:'visible',textOverflow:'clip'});
  const region=element('quantum-iris-region',16,304,0,200);
  const list={...element('quantum-iris-list',20,300,30,112),role:'tablist',orientation:'horizontal',flexWrap:'wrap'};
  const makeTab=(id,label,selected,l,r,t,b)=>({...element(id,l,r,t,b),text:label,tag:'BUTTON',role:'tab',selected,whiteSpace:'normal',overflowWrap:'anywhere'});
  const a=makeTab('quantum-iris-tab-a','First option','true',70,250,35,71),b=makeTab('quantum-iris-tab-b','Second option','false',60,260,71,107);
  const good={region,list,tabs:[a,b]};
  assert.doesNotThrow(()=>assertQuantumTabsLayout(good,320));
  for(const bad of [
    {...good,list:{...list,flexWrap:'nowrap'}},{...good,list:{...list,scrollWidth:330}},
    {...good,tabs:[{...a,scrollHeight:90},b]},{...good,tabs:[{...a,overflowX:'hidden'},b]},
    {...good,tabs:[{...a,text:'First'},b]},{...good,tabs:[{...a,selected:'false'},b]},
    {...good,tabs:[a,{...b,right:330}]},{...good,tabs:[{...a,textOverflow:'ellipsis'},b]},
  ])assert.throws(()=>assertQuantumTabsLayout(bad,320));
  assert.throws(()=>assertQuantumTabsLayout(good,768),'large viewport should preserve a single-row height');
  const wide={region:element('quantum-iris-region',16,752,0,200),
    list:{...element('quantum-iris-list',20,370,30,78),role:'tablist',orientation:'horizontal',flexWrap:'wrap'},
    tabs:[makeTab('quantum-iris-tab-a','First option','true',25,190,36,72),makeTab('quantum-iris-tab-b','Second option','false',190,365,36,72)]};
  assert.doesNotThrow(()=>assertQuantumTabsLayout(wide,768));
  assert.doesNotThrow(()=>assertQuantumTabsLayout(wide,1440));
});

test('Quantum forced focus witness requires exact active native tab, media, selection and visible Highlight', async () => {
  const { assertQuantumNativeFocus, assertQuantumForcedTabFocus }=await import('../../../scripts/quantum-selection-browser-contract.mjs');
  const id='quantum-iris-tab-a',highlight=[0,95,204,255];
  const good={id,tag:'BUTTON',type:'button',role:'tab',ref:'BUTTON',state:'active',selected:'true',forced:true,
    focused:true,focusVisible:true,forcedAdjust:'auto',highlight,outline:{style:'solid',width:'2px',color:highlight},
    activeElement:{id,tag:'BUTTON',role:'tab',selected:'true',focusVisible:true}};
  assert.doesNotThrow(()=>assertQuantumForcedTabFocus(good,id));
  // Both actual packed/wrapper Chrome documents measured this independently
  // resolved system Highlight and the exact same outline RGBA. A system
  // color need not be fully opaque to be the requested Highlight.
  const observed=[5,0,72,204];
  const observedState={...good,highlight:observed,outline:{...good.outline,color:observed}};
  assert.doesNotThrow(()=>assertQuantumForcedTabFocus(observedState,id));
  for(const bad of [
    {...observedState,outline:{...observedState.outline,color:[5,0,72,255]}},
    {...observedState,outline:{...observedState.outline,color:[5,0,73,204]}},
    {...observedState,highlight:[5,0,72,0],outline:{...observedState.outline,color:[5,0,72,0]}},
    {...observedState,highlight:[5,0,256,204],outline:{...observedState.outline,color:[5,0,256,204]}},
    {...observedState,highlight:[5,0,72,204.5],outline:{...observedState.outline,color:[5,0,72,204.5]}},
    {...good,forced:false},{...good,focused:false},{...good,focusVisible:false},{...good,selected:'false'},
    {...good,activeElement:{id:'quantum-iris-list',role:'tablist',tag:'DIV',selected:null,focusVisible:true}},
    {...good,activeElement:{...good.activeElement,focusVisible:false}},
    {...good,highlight:null,outline:{...good.outline,color:null}},
    {...good,outline:{...good.outline,width:'0px'}},
    {...good,outline:{...good.outline,color:[1,2,3,255]}},
  ]) assert.throws(()=>assertQuantumForcedTabFocus(bad,id));
  assert.throws(()=>assertQuantumNativeFocus({...good,focused:false,activeElement:{id:'quantum-iris-list',role:'tablist'}},id,{forced:true,role:'tab',selected:'true',focusVisible:true}),/quantum-iris-list.*tablist/);
});

test('forced keyboard journey enables media before trusted input and never accepts a list-root detour', async () => {
  const { runQuantumForcedKeyboardJourney }=await import('../../../scripts/quantum-selection-browser-contract.mjs');
  // Orchestration contract only; actual focus and native events are measured
  // by the separately executed packed/generated-wrapper Chrome witness.
  const harness=stale=>{
    const events=[],diagnostics=[];let forced=false,active='previous';
    const origin='quantum-iris-before',check='quantum-iris-check',tab='quantum-iris-tab-a',list='quantum-iris-list';
    const role=id=>id===check?'checkbox':id===tab?'tab':id===list?'tablist':null;
    const snapshot=async id=>({id,tag:'BUTTON',type:'button',ref:id===origin?undefined:'BUTTON',role:role(id),forced,
      state:id===check?'checked':id===tab?'active':undefined,checked:id===check?'true':null,selected:id===tab?'true':null,
      focused:active===id,focusVisible:active===id&&id!==origin,forcedAdjust:'auto',highlight:[0,95,204,255],
      outline:{style:'solid',width:'2px',color:[0,95,204,255]},activeElement:{id:active,tag:active===list?'DIV':'BUTTON',role:role(active),
        selected:active===tab?'true':null,checked:active===check?'true':null,focusVisible:active!==origin}});
    const send=async(method,args)=>{assert.equal(method,'Emulation.setEmulatedMedia');forced=args.features.find(f=>f.name==='forced-colors').value==='active';events.push('media:'+forced);};
    const click=async selector=>{assert.ok(forced,'forced mode before real pointer origin');assert.equal(selector,'#'+origin);active=origin;events.push('click:'+active);};
    const key=async(name,code,native)=>{assert.ok(forced);assert.deepEqual([name,code,native],['Tab','Tab',9]);active=active===origin?check:active===check?(stale?list:tab):active===list?tab:'unexpected';events.push('key:'+active);};
    const poll=async(_label,fn)=>{assert.equal(await fn(),true);return true;};
    return {events,diagnostics,inputs:{send,click,key,poll,snapshot,diagnostic:message=>diagnostics.push(message),settle:async()=>{},health:()=>{}}};
  };
  const first=harness(false);await runQuantumForcedKeyboardJourney(first.inputs,'first forced keyboard',false);
  assert.deepEqual(first.events,['media:true','click:quantum-iris-before','key:quantum-iris-check','key:quantum-iris-tab-a','media:false']);
  assert.deepEqual(first.diagnostics,[]);
  const stale=harness(true);
  await assert.rejects(()=>runQuantumForcedKeyboardJourney(stale.inputs,'post-pointer re-entry',true),/quantum-iris-list.*tablist/);
  assert.deepEqual(stale.events,['media:true','click:quantum-iris-before','key:quantum-iris-check','key:quantum-iris-list','key:quantum-iris-tab-a','media:false'],'extra trusted Tab is characterization only and strict journey still fails');
  assert.equal(stale.diagnostics.length,1);assert.match(stale.diagnostics[0],/strict first-Tab gate FAILED.*quantum-iris-list.*tablist.*next=.*quantum-iris-tab-a/);
});

// Minimal focus-tree harness for testing the adapter's eligibility and timing
// rules. The independent packed Chrome first-Tab witness remains the actual
// integration evidence, including real Radix event ordering and native focus.
function quantumEntryFixture() {
  const match=(node,selector)=>selector.split(',').some(item=>{
    const s=item.trim();if(s===':focus-visible')return node.focusVisible;
    if(s===':disabled')return node.hasAttribute('disabled');
    const attrs=[...s.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)];
    return attrs.length>0&&attrs.every(([,key,value])=>value===undefined?node.hasAttribute(key):node.getAttribute(key)===value);
  });
  class Host {
    constructor(doc,attrs={}){this.ownerDocument=doc;this.attrs=new Map(Object.entries(attrs));this.children=[];this.parentElement=null;this.focusVisible=true;this.rect={width:10,height:10};this.css={display:'block',visibility:'visible',opacity:'1'};this.listeners=[];this.hits=0;this.canFocus=true;}
    get isConnected(){return this===this.ownerDocument.body||!!this.parentElement?.isConnected;}
    get tabIndex(){return Number(this.getAttribute('tabindex')??-1);}
    getAttribute(name){return this.attrs.get(name)??null;}
    hasAttribute(name){return this.attrs.has(name);}
    setAttribute(name,value){this.attrs.set(name,value);}
    add(...children){for(const child of children){child.parentElement=this;this.children.push(child);}return this;}
    matches(selector){return match(this,selector);}
    closest(selector){return this.matches(selector)?this:this.parentElement?.closest(selector)??null;}
    querySelectorAll(selector){return this.children.flatMap(child=>[...(child.matches(selector)?[child]:[]),...child.querySelectorAll(selector)]);}
    getBoundingClientRect(){return this.rect;}
    getClientRects(){return this.rect.width&&this.rect.height?[this.rect]:[];}
    focus(){this.hits++;if(this.canFocus)this.ownerDocument.activeElement=this;}
    addEventListener(name,handler,capture){this.listeners.push({name,handler,capture});}
    removeEventListener(name,handler,capture){this.listeners=this.listeners.filter(item=>item.name!==name||item.handler!==handler||item.capture!==capture);}
    dispatchEvent(event){event.target=this;for(const item of [...this.listeners])if(item.name===event.type)item.handler(event);return !event.defaultPrevented;}
    dispatchEntry(){const event=new this.ownerDocument.defaultView.CustomEvent('rovingFocusGroup.onEntryFocus',{bubbles:false,cancelable:true});event.preventDefault();return this.dispatchEvent(event);}
  }
  class EntryEvent {constructor(type,options){this.type=type;this.bubbles=options.bubbles;this.cancelable=options.cancelable;this.defaultPrevented=false;}preventDefault(){if(this.cancelable)this.defaultPrevented=true;}}
  const doc={defaultView:{HTMLElement:Host,CustomEvent:EntryEvent,getComputedStyle:node=>node.css}};
  const make=attrs=>new Host(doc,attrs);doc.body=make({});
  const list=make({role:'tablist','data-orientation':'horizontal',tabindex:'0'});
  const tab=(id,selected=false,index=-1)=>make({id,role:'tab','data-radix-collection-item':'',tabindex:String(index),'aria-selected':String(selected)});
  const first=tab('first'),current=tab('current',false,0),selected=tab('selected',true);
  const outside=make({id:'outside',tabindex:'0'});list.add(first,current,selected);doc.body.add(outside,list);doc.activeElement=list;
  const event=(target=list,trusted=true)=>({target,currentTarget:list,isTrusted:trusted,defaultPrevented:false,nativeEvent:{defaultPrevented:false},
    preventDefault(){this.defaultPrevented=true;this.nativeEvent.defaultPrevented=true;}});
  return {doc,make,list,tab,first,current,selected,outside,event};
}

test('Quantum keyboard re-entry selects only a same-list eligible registered tab and preserves native state', async () => {
  const { handleQuantumTabListFocus }=await import('../../../src/ui/components/quantum-gate/_tab-entry-focus.ts');
  const cases=[
    ['selected',()=>{},'selected'],
    ['disabled selected',f=>f.selected.setAttribute('disabled',''),'current'],
    ['aria disabled selected',f=>f.selected.setAttribute('aria-disabled','true'),'current'],
    ['Radix disabled selected',f=>f.selected.setAttribute('data-disabled',''),'current'],
    ['hidden selected',f=>f.selected.css.visibility='hidden','current'],
    ['unrendered selected',f=>f.selected.rect.width=0,'current'],
    ['inert ancestor selected',f=>f.selected.setAttribute('inert',''),'current'],
    ['invisible selected',f=>f.selected.css.opacity='0','current'],
    ['disabled selected and current',f=>{f.selected.setAttribute('disabled','');f.current.setAttribute('disabled','');},'first'],
    ['selected no focus',f=>f.selected.canFocus=false,'current'],
    ['all ineligible',f=>{f.selected.setAttribute('hidden','');f.current.setAttribute('disabled','');f.first.setAttribute('aria-hidden','true');},'list'],
  ];
  for(const [label,change,winner] of cases){
    const f=quantumEntryFixture();change(f);
    const expectedSelection=[f.first,f.current,f.selected].map(n=>[n.getAttribute('aria-selected'),n.tabIndex]);
    const nested=f.make({role:'tablist',tabindex:'0'}).add(f.tab('nested-selected',true,0));
    const ordinary=f.make({role:'tab',tabindex:'0','aria-selected':'true'});f.list.add(nested,ordinary);
    handleQuantumTabListFocus(f.event());assert.equal(f.doc.activeElement,f.list,label+' never focuses synchronously');
    await Promise.resolve();assert.equal(f.doc.activeElement,f[winner],label);
    assert.equal(nested.children[0].hits,0,label+' nested list excluded');assert.equal(ordinary.hits,0,label+' unregistered role tab excluded');
    assert.deepEqual([f.first,f.current,f.selected].map(n=>[n.getAttribute('aria-selected'),n.tabIndex]),expectedSelection,label+' selection/tabIndex remain Radix-owned (including manual mode)');
    assert.equal(f.list.listeners.length,0,label+' temporary native listener removed');
  }
});

test('Quantum re-entry defers to native dispatch, caller prevention and intentional focus or leave', async () => {
  const { handleQuantumTabListFocus }=await import('../../../src/ui/components/quantum-gate/_tab-entry-focus.ts');
  for(const [label,setup,after] of [
    ['pointer-visible false',f=>{f.list.focusVisible=false;return f.event()},()=>{}],
    ['untrusted focus',f=>f.event(f.list,false),()=>{}],
    ['direct child/arrow focus',f=>{f.doc.activeElement=f.current;return f.event(f.current)},()=>{}],
    ['caller child prevented before parent',f=>{const e=f.event();e.preventDefault();return e},()=>{}],
    ['caller ancestor prevented later',f=>f.event(),(f,e)=>e.preventDefault()],
    ['native entry event dispatched and blocked',f=>f.event(),f=>f.list.dispatchEntry()],
    ['native entry focused current',f=>f.event(),f=>{f.list.dispatchEntry();f.current.focus()}],
    ['Shift+Tab leave or caller moves focus',f=>f.event(),f=>f.outside.focus()],
    ['root detached',f=>f.event(),f=>{f.list.parentElement=null;}],
    ['root inert',f=>f.event(),f=>f.list.setAttribute('inert','')],
  ]){
    const f=quantumEntryFixture();const e=setup(f);let calls=0;
    handleQuantumTabListFocus(e,()=>{calls++;});after(f,e);const expected=f.doc.activeElement;await Promise.resolve();
    assert.equal(calls,1,label+' caller receives original event even when already prevented');
    assert.equal(f.doc.activeElement,expected,label);assert.equal(f.selected.hits,0,label+' no fallback focus');assert.equal(f.list.listeners.length,0,label+' listener cleaned');
  }
  const prevented=quantumEntryFixture();let parentCalls=0;handleQuantumTabListFocus(prevented.event(),event=>{parentCalls++;event.preventDefault();});await Promise.resolve();
  assert.equal(parentCalls,1);assert.equal(prevented.doc.activeElement,prevented.list);assert.equal(prevented.selected.hits,0);
  const moved=quantumEntryFixture();handleQuantumTabListFocus(moved.event(),()=>moved.outside.focus());await Promise.resolve();assert.equal(moved.doc.activeElement,moved.outside);

  // A caller's cancelable native entry hook must still be consulted when
  // the stale pointer flag skips Radix's own dispatch. Do not duplicate
  // that event when Radix already dispatched it.
  const hook='rovingFocusGroup.onEntryFocus';
  const blocked=quantumEntryFixture();let blockedEvents=0;
  blocked.list.addEventListener(hook,event=>{blockedEvents++;assert.equal(event.bubbles,false);assert.equal(event.cancelable,true);event.preventDefault();},false);
  handleQuantumTabListFocus(blocked.event());await Promise.resolve();
  assert.equal(blockedEvents,1,'missing native entry still gives caller its veto');assert.equal(blocked.doc.activeElement,blocked.list);
  const allowed=quantumEntryFixture();let allowedEvents=0;allowed.list.addEventListener(hook,()=>allowedEvents++,false);
  handleQuantumTabListFocus(allowed.event());await Promise.resolve();assert.equal(allowedEvents,1);assert.equal(allowed.doc.activeElement,allowed.selected);
  const alternate=quantumEntryFixture();let alternateEvents=0;alternate.list.addEventListener(hook,()=>{alternateEvents++;alternate.outside.focus();},false);
  handleQuantumTabListFocus(alternate.event());await Promise.resolve();assert.equal(alternateEvents,1);assert.equal(alternate.doc.activeElement,alternate.outside);assert.equal(alternate.selected.hits,0,'entry listener alternate focus is not stolen');
  const native=quantumEntryFixture();let nativeEvents=0;native.list.addEventListener(hook,()=>nativeEvents++,false);
  handleQuantumTabListFocus(native.event());native.list.dispatchEntry();await Promise.resolve();
  assert.equal(nativeEvents,1,'do not duplicate an actual native entry event');assert.equal(native.doc.activeElement,native.list);
});

test('separate caller-owned manual tab witness distinguishes intentional prevention and true native activation', async () => {
  const { assertQuantumCallerTabs }=await import('../../../scripts/quantum-caller-tabs-browser-contract.mjs');
  const id='quantum-caller-list',base={tag:'BUTTON',role:'tab',registered:true,nearest:id,selected:'false',disabled:false,panel:null};
  const list={id,tag:'SECTION',role:'tablist',orientation:'horizontal',listRef:'SECTION',callerRef:'SECTION',order:'child|parent',parentPrevented:'true',parentTrusted:'true',childTrusted:'true',keys:[]};
  const a={...base,id:'quantum-caller-a',selected:'true',panel:{role:'tabpanel',text:'First manual panel'}};
  const disabled={...base,id:'quantum-caller-disabled',disabled:true},b={...base,id:'quantum-caller-b'};
  const good={list,active:{id,tag:'SECTION',role:'tablist',visible:true},tabs:[a,disabled,b]};
  const blocked={selected:0,focus:id,keyboard:true,prevented:true};
  assert.doesNotThrow(()=>assertQuantumCallerTabs(good,blocked));
  for(const bad of [
    {...good,list:{...list,order:'parent|child'}},{...good,list:{...list,parentPrevented:'false'}},
    {...good,list:{...list,callerRef:'DIV'}},{...good,active:{...good.active,id:a.id,role:'tab',tag:'BUTTON'}},
    {...good,tabs:[a,{...disabled,disabled:false},b]},{...good,tabs:[{...a,panel:null},disabled,b]},
  ])assert.throws(()=>assertQuantumCallerTabs(bad,blocked));
  const keys=[{key:'ArrowRight',id:a.id,trusted:true,shift:false}];
  const manual={...good,list:{...list,keys},active:{id:b.id,tag:'BUTTON',role:'tab',visible:true}};
  const moved={selected:0,focus:b.id,keyboard:true,prevented:true,keys};
  assert.doesNotThrow(()=>assertQuantumCallerTabs(manual,moved));
  assert.throws(()=>assertQuantumCallerTabs({...manual,list:{...manual.list,keys:[{...keys[0],trusted:false}]}},moved));
  assert.throws(()=>assertQuantumCallerTabs({...manual,tabs:[{...a,selected:'false',panel:null},disabled,{...b,selected:'true',panel:{role:'tabpanel',text:'Second manual panel'}}]},moved));
});
