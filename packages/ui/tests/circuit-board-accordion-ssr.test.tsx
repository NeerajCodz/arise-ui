import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Circuit from '../../../src/ui/components/circuit-board/accordion';
import { Accordion as Public } from '../../../src/ui/handlers/accordion';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import theme from '../../../src/ui/config/components/circuit-board.json';
import { readFileSync } from 'node:fs';
import { VERSIONS } from '../../../packages/core/src/versions';
import * as ambient from '../../../src/pages/showcases/_components/showcase-ambient-effects';

const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const part=(markup:string,id:string)=>{
  const tags=[...markup.matchAll(/<[a-z][^>]*>/gi)].map(m=>m[0]).filter(tag=>tag.includes('data-pcb-probe="'+id+'"'));
  assert.equal(tags.length,1,'one native '+id);return tags[0];
};
const attr=(tag:string,name:string)=>tag.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1];
const classes=(tag:string)=>(attr(tag,'class')??'').replaceAll('&gt;','>').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const icon=(html:string)=>html.match(/<svg[^>]*data-circuit-accordion-indicator=""[^>]*>/)?.[0];
const link=(trigger:string,region:string)=>{
  assert.match(trigger,/^<button\b[^>]* type="button"/);
  assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.ok(attr(trigger,'id')&&attr(region,'id'));
  assert.equal(attr(trigger,'aria-controls'),attr(region,'id'));
  assert.equal(attr(region,'aria-labelledby'),attr(trigger,'id'));
  assert.equal(attr(region,'role'),'region');
};
const publicFixture=(uiType:string,effects:'on'|'off',animated?:boolean)=><Public version="circuit-board" uiType={uiType} type="single" defaultValue="a" collapsible effects={effects} animated={animated}>
  <Public.Item data-pcb-probe="item" value="a">
    <Public.Trigger data-pcb-probe="trigger">Signal <svg data-caller-svg="" aria-hidden="true" /></Public.Trigger>
    <Public.Content data-pcb-probe="region"><p>PCB telemetry</p></Public.Content>
  </Public.Item>
  <Public.Item value="disabled" disabled>
    <Public.Trigger data-pcb-probe="disabled">Locked</Public.Trigger><Public.Content>Unavailable</Public.Content>
  </Public.Item>
</Public>;
function hsl(key:keyof typeof theme.theme){
  const [h,s0,l0]=theme.theme[key].split(' ').map(parseFloat),s=s0/100,l=l0/100,a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));});
}
function contrast(a:number[],b:number[]){
  const lum=(v:number[])=>v.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
const mix=(a:number[],b:number[],p:number)=>a.map((c,i)=>c*p+b[i]*(1-p));

async function stock(html:string,powered:boolean){
  const item=part(html,'item'),trigger=part(html,'trigger'),region=part(html,'region');
  assert.match(item,/data-circuit-accordion-item=""/,'expected actual Circuit PCB leaf, not raw Radix');
  link(trigger,region);assert.match(part(html,'disabled'),/ disabled=""/);
  assert.equal((html.match(/<h3\b/g)??[]).length,2);
  assert.equal((html.match(/data-caller-svg=/g)??[]).length,1);
  assert.match(html,/<p>PCB telemetry<\/p>/);
  const chevron=icon(html);assert.ok(chevron,'one actual owned native chevron');
  assert.equal(attr(chevron,'aria-hidden'),'true');assert.equal(attr(chevron,'focusable'),'false');
  assert.equal((html.match(/data-circuit-accordion-indicator=""/g)??[]).length,2);
  assert.ok(classes(item).includes('border-b'));
  assert.ok(classes(trigger).includes('font-mono')&&classes(trigger).includes('uppercase'));
  assert.doesNotMatch(trigger,/transition-all|gt;svg/);
  assert.doesNotMatch(region,/animate-accordion|transition-all/);
  const compiled=(await compile('@theme { --spacing:.25rem; } @tailwind utilities;')).build([...new Set([...classes(item),...classes(trigger),...classes(region),...classes(chevron)])]);
  assert.match(compiled,/border-bottom-style:\s*var\(--tw-border-style\);\s*border-bottom-width:\s*1px/);
  assert.match(compiled,/border-color:\s*color-mix\(in srgb,var\(--cb-trace-lit\) 58%,var\(--cb-trace\)\)/);
  assert.match(compiled,/color:\s*color-mix\(in srgb,var\(--cb-trace-lit\) 70%,var\(--cb-trace-dim\)\)/);
  assert.match(compiled,/&\[data-state=open\]>\[data-circuit-accordion-indicator\]\s*\{\s*rotate:\s*180deg/);
  assert.match(compiled,/outline-width:\s*2px/);assert.match(compiled,/outline-offset:\s*-3px/);
  assert.match(compiled,/outline-color:\s*Highlight/);
  if(powered){
    assert.ok(classes(chevron).includes('transition-[rotate]'));
    assert.match(compiled,/transition-property:\s*rotate;/);
    assert.match(compiled,/transition-duration:\s*160ms/);
    assert.match(compiled,/prefers-reduced-motion: reduce/);assert.match(compiled,/forced-colors: active/);
    assert.match(compiled,/forced-colors:none/);assert.match(compiled,/drop-shadow\(0 0 5px var\(--tw-drop-shadow-color, var\(--cb-trace-lit\)\)\)/);
  }else{
    assert.ok(!classes(chevron).includes('transition-[rotate]'));
    assert.doesNotMatch(compiled,/transition-property:\s*rotate|drop-shadow\(0 0 5px/);
  }
}

test('public Circuit Default and Outline restore the native PCB seam and powered disclosure',async()=>{
  for(const kind of ['default','outline'])for(const mode of ['on','off'] as const)await stock(await render(publicFixture(kind,mode)),mode==='on');
  await stock(await render(publicFixture('outline','on',false)),false);
});

test('PCB authored trace mix meets contrast against the known dark backings without recoloring the open trace',()=>{
  const lit=hsl('--cb-trace-lit'),oldSeam=hsl('--cb-trace'),oldDim=hsl('--cb-trace-dim'),seam=mix(lit,oldSeam,.58),ink=mix(lit,oldDim,.70);
  const backings=[hsl('--cb-surface'),[28/255,28/255,34/255],[25/255,49/255,59/255],[10/255,14/255,20/255]];
  assert.ok(contrast(oldSeam,backings[2])<3&&contrast(oldDim,backings[2])<4.5);
  for(const b of backings){assert.ok(contrast(seam,b)>=3);assert.ok(contrast(ink,b)>=4.5);assert.ok(contrast(lit,b)>=4.5);}
});

test('public Circuit raw/Slot/caller-owned and explicit nonstock parts retain native ownership',async()=>{
  for(const kind of ['unstyled','soft','ghost','custom']){
    const html=await render(publicFixture(kind,'off'));
    assert.doesNotMatch(html,/data-circuit-accordion-(?:item|indicator)=/);link(part(html,'trigger'),part(html,'region'));
    assert.deepEqual(classes(part(html,'item')),[]);assert.deepEqual(classes(part(html,'trigger')),[]);assert.deepEqual(classes(part(html,'region')),[]);
  }
  const html=await render(<Public version="circuit-board" type="multiple" uiType="outline" defaultValue={['slot','raw','caller']}>
    <Public.Item value="slot" asChild><article data-pcb-probe="slot-item">
      <Public.Trigger asChild data-pcb-probe="slot-trigger"><button style={{border:'3px solid red'}}>Caller</button></Public.Trigger>
      <Public.Content asChild><section data-pcb-probe="slot-region">Panel</section></Public.Content>
    </article></Public.Item>
    <Public.Item value="raw" className="own-item">
      <Public.Trigger data-pcb-probe="raw-trigger" dangerouslySetInnerHTML={{__html:'<i>Raw trigger</i>'}} />
      <Public.Content data-pcb-probe="raw-region" dangerouslySetInnerHTML={{__html:'<p>Raw region</p>'}} />
    </Public.Item>
    <Public.Item value="caller" style={{borderWidth:3}}>
      <Public.Trigger data-pcb-probe="caller-trigger" className="caller-trigger">Owned</Public.Trigger>
      <Public.Content data-pcb-probe="caller-region" forceMount className="caller-region" style={{paddingInline:5}}>Owned region</Public.Content>
    </Public.Item>
  </Public>);
  assert.match(part(html,'slot-item'),/^<article /);assert.match(part(html,'slot-region'),/^<section /);
  assert.match(part(html,'slot-trigger'),/border:3px solid red/);
  assert.match(html,/<i>Raw trigger<\/i>/);assert.match(html,/<p>Raw region<\/p>/);
  assert.deepEqual(classes(part(html,'caller-trigger')),['caller-trigger']);
  assert.deepEqual(classes(part(html,'caller-region')),['caller-region']);
  assert.match(part(html,'caller-region'),/padding-inline:5px/);
  for(const kind of ['slot','raw','caller'])link(part(html,kind+'-trigger'),part(html,kind+'-region'));
  assert.doesNotMatch(html,/data-circuit-accordion-(?:item|indicator)=/);
});

test('direct Circuit ordinary hosts and direct caller-owned native Slot preserve linkage',async()=>{
  const html=renderToStaticMarkup(<Circuit.Accordion type="single" defaultValue="a" collapsible>
    <Circuit.AccordionItem data-pcb-probe="item" value="a">
      <Circuit.AccordionTrigger data-pcb-probe="trigger" effects="off">Signal <svg data-caller-svg="" aria-hidden="true" /></Circuit.AccordionTrigger>
      <Circuit.AccordionContent data-pcb-probe="region"><p>PCB telemetry</p></Circuit.AccordionContent>
    </Circuit.AccordionItem>
    <Circuit.AccordionItem value="disabled" disabled><Circuit.AccordionTrigger effects="off" data-pcb-probe="disabled">Locked</Circuit.AccordionTrigger><Circuit.AccordionContent>Unavailable</Circuit.AccordionContent></Circuit.AccordionItem>
  </Circuit.Accordion>);
  await stock(html,false);
  const raw=renderToStaticMarkup(<Circuit.Accordion type="single" defaultValue="slot">
    <Circuit.AccordionItem value="slot" asChild><article data-pcb-probe="slot-item">
      <Circuit.AccordionTrigger asChild data-pcb-probe="slot-trigger"><button>Caller</button></Circuit.AccordionTrigger>
      <Circuit.AccordionContent asChild><section data-pcb-probe="slot-region">Panel</section></Circuit.AccordionContent>
    </article></Circuit.AccordionItem>
  </Circuit.Accordion>);
  assert.match(part(raw,'slot-item'),/^<article /);assert.match(part(raw,'slot-region'),/^<section /);
  link(part(raw,'slot-trigger'),part(raw,'slot-region'));assert.doesNotMatch(raw,/data-circuit-accordion-(?:item|indicator)=/);
});

test('isolated valid direct Circuit Item Slot and raw hosts retain the original authored dim seam',()=>{
  const original=['border-b','border-[var(--cb-trace)]'];
  for(const owned of ['', 'caller-item']){
    const html=renderToStaticMarkup(<Circuit.Accordion type="single" defaultValue="slot">
      <Circuit.AccordionItem value="slot" asChild className={owned||undefined}>
        <article data-pcb-probe="slot-item">Native caller Slot</article>
      </Circuit.AccordionItem>
    </Circuit.Accordion>);
    const tag=part(html,'slot-item');assert.match(tag,/^<article /);
    assert.deepEqual(classes(tag),owned?[...original,owned]:original,'original valid direct Slot item seam');
    assert.match(html,/>Native caller Slot<\/article>/);
    assert.doesNotMatch(tag,/data-circuit-accordion-item=/);
  }
  const raw=renderToStaticMarkup(<Circuit.Accordion type="single" defaultValue="raw">
    <Circuit.AccordionItem value="raw" data-pcb-probe="raw-item" className="caller-item" dangerouslySetInnerHTML={{__html:'<i>Raw item</i>'}} />
  </Circuit.Accordion>);
  const tag=part(raw,'raw-item');assert.match(tag,/^<div /);
  assert.deepEqual(classes(tag),[...original,'caller-item'],'original valid direct raw item seam');
  assert.match(raw,/<i>Raw item<\/i>/);assert.doesNotMatch(tag,/data-circuit-accordion-item=/);
});

test('Circuit Accordion removes only the powered gallery owner filter under forced colors without a filter transition',async()=>{
  const scope=ambient.resolveCircuitAccordionAmbientEffectsClassName;
  const classes=ambient.resolveShowcaseAmbientEffects('circuit-board',true,scope).split(/\s+/);
  const original='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';
  const baseline=(await compile('@theme { --spacing: .25rem; } @tailwind utilities;')).build(original.split(/\s+/));
  const compiled=(await compile('@theme { --spacing: .25rem; } @tailwind utilities;')).build(classes);
  assert.match(baseline,/--tw-drop-shadow-size:\s*drop-shadow\(0 0 12px var\(--tw-drop-shadow-color, rgba\(34,211,238,0\.35\)\)\);/);
  const forcedFilter=/@media \(forced-colors: active\)\s*\{\s*filter:\s*none;\s*\}/;
  const forcedColor=/@media \(forced-colors: active\)\s*\{\s*transition-property:\s*color;\s*\}/;
  assert.match(compiled,forcedFilter,'actual locked forced rule must disable the cyan ambient wrapper filter');
  assert.match(compiled,forcedColor,'only finite color transition remains; filter must not interpolate on media change');
  assert.deepEqual(classes,[...original.split(/\s+/),'forced-colors:[filter:none]','forced-colors:[transition-property:color]']);
  const normal=compiled.replace(/^\.forced-colors[^\n]*\{\n(?:[^\n]*\n)*?^\}/gm,'').replace(/\n{2,}/g,'\n');
  assert.equal(normal.replace(/\n/g,''),baseline.replace(/\n/g,''),'ordinary powered CSS byte-preserved aside from forced rules');
  assert.ok(compiled.search(forcedFilter)>compiled.indexOf('--tw-drop-shadow-size:'));
  assert.ok(compiled.search(forcedColor)>compiled.indexOf('transition-property: all;'));
});

test('Circuit Accordion ambient override is gallery-only and preserves all 21 family defaults and existing scoped routes',()=>{
  const scope=ambient.resolveCircuitAccordionAmbientEffectsClassName;
  const original='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';
  const own=original+' forced-colors:[filter:none] forced-colors:[transition-property:color]';
  const tooltip='transition-all duration-300 [@media(forced-colors:none)]:[&_[data-neon-tooltip-trigger]]:[filter:var(--tw-blur,)_var(--tw-brightness,)_var(--tw-contrast,)_var(--tw-grayscale,)_var(--tw-hue-rotate,)_var(--tw-invert,)_var(--tw-saturate,)_var(--tw-sepia,)_var(--tw-drop-shadow,)_drop-shadow(0_0_12px_rgba(34,211,238,0.35))]';
  const hover=tooltip.replace('data-neon-tooltip-trigger','data-angular-hover-trigger-ref');
  assert.equal(VERSIONS.length,21);
  assert.equal(typeof scope,'function');
  for(const version of VERSIONS){
    for(const override of [undefined,scope,ambient.resolveTooltipAmbientEffectsClassName,ambient.resolveAngularHoverAmbientEffectsClassName])
      assert.equal(ambient.resolveShowcaseAmbientEffects(version,false,override),'',version+' Effects Off');
    assert.equal(ambient.resolveShowcaseAmbientEffects(version,true),original,version+' default gallery unchanged');
    assert.equal(ambient.resolveShowcaseAmbientEffects(version,true,scope),version==='circuit-board'?own:original,version+' scoped Accordion owner');
    assert.equal(ambient.resolveShowcaseAmbientEffects(version,true,ambient.resolveTooltipAmbientEffectsClassName),version==='neon'?tooltip:original);
    assert.equal(ambient.resolveShowcaseAmbientEffects(version,true,ambient.resolveAngularHoverAmbientEffectsClassName),version==='angular-corner'?hover:original);
  }
  const route=readFileSync('src/pages/showcases/layout/AccordionShowcase.tsx','utf8');
  const template=readFileSync('src/pages/showcases/_components/ShowcaseTemplate.tsx','utf8');
  const grid=readFileSync('src/pages/showcases/_components/VersionGrid.tsx','utf8');
  assert.match(route,/ambientEffectsClassName=\{resolveCircuitAccordionAmbientEffectsClassName\}/);
  assert.match(template,/const effectClass = resolveShowcaseAmbientEffects\(version, effectsEnabled, ambientEffectsClassName\);/);
  assert.match(template,/<div className=\{effectClass\}>\{component\}<\/div>/);
  assert.match(template,/\[renderComponent, selectedType, selectedVariant, effectsEnabled, ambientEffectsClassName\]/);
  assert.match(grid,/min-h-\[200px\][^"\n]*overflow-hidden/);
});

test('Circuit stock native chevron keeps ordinary lime and owns only its forced ButtonText/disabled GrayText stroke',async()=>{
  const forced=['forced-colors:stroke-[ButtonText]','forced-colors:[button:disabled>&]:stroke-[GrayText]'];
  for(const kind of ['default','outline'])for(const [effects,animated] of [['off',undefined],['on',undefined],['on',false]] as const){
    const powered=effects==='on'&&animated!==false;
    const html=await render(publicFixture(kind,effects,animated));
    const icons=[...html.matchAll(/<svg\b[^>]*data-circuit-accordion-indicator=""[^>]*>/g)].map(x=>x[0]);
    assert.equal(icons.length,2,'one native owned SVG per ordinary native trigger including disabled');
    assert.match(part(html,'disabled'),/ disabled=""/);
    for(const tag of icons){
      assert.equal(attr(tag,'stroke'),'currentColor','real Lucide native SVG stroke ownership');
      assert.equal(attr(tag,'aria-hidden'),'true');assert.equal(attr(tag,'focusable'),'false');
      const tokens=classes(tag);
      const css=(await compile('@theme { --spacing:.25rem; } @tailwind utilities;')).build(tokens);
      assert.match(css,/color:\s*var\(--cb-trace-lit\);/,'ordinary authored lit trace remains');
      assert.match(css,/@media \(forced-colors: active\)\s*\{\s*stroke:\s*ButtonText;/,'owned SVG must explicitly resolve native system ButtonText under forced colors');
      assert.match(css,/@media \(forced-colors: active\)\s*\{\s*button:disabled\s*>\s*&\s*\{\s*stroke:\s*GrayText;/,'only actual native disabled parent uses GrayText');
      assert.deepEqual(tokens.filter(token=>!forced.includes(token)),['lucide','lucide-chevron-down','h-4','w-4','shrink-0','text-[color:var(--cb-trace-lit)]',
        ...(powered?['transition-[rotate]','duration-160','motion-reduce:transition-none','forced-colors:transition-none']:[])],
        'exact original ordinary glyph geometry, motion and authored role');
      for(const token of forced)assert.ok(tokens.includes(token),token);
      const ordinary=(await compile('@theme { --spacing:.25rem; } @tailwind utilities;')).build(tokens.filter(token=>!forced.includes(token)));
      const stripped=css.replace(/^\.forced-colors[^\n]*stroke[^\n]*\{\n(?:[^\n]*\n)*?^\}\n/gm,'');
      assert.equal(stripped,ordinary,'actual compiled ordinary motion, lime and native geometry byte-preserved');
    }
    const caller=html.match(/<svg\b[^>]*data-caller-svg=""[^>]*>/)?.[0];
    assert.ok(caller);assert.doesNotMatch(caller,/ButtonText|GrayText|data-circuit-accordion-indicator/,'caller-owned SVG untouched');
  }
  const directCaller=renderToStaticMarkup(<Circuit.Accordion type="single" defaultValue="a"><Circuit.AccordionItem value="a">
    <Circuit.AccordionTrigger className="caller-trigger"><svg data-caller-svg="" />Caller</Circuit.AccordionTrigger>
    <Circuit.AccordionContent>Content</Circuit.AccordionContent></Circuit.AccordionItem></Circuit.Accordion>);
  assert.doesNotMatch(directCaller,/ButtonText|GrayText|data-circuit-accordion-indicator/,'legacy direct caller branch unchanged');
  assert.match(directCaller,/h-4 w-4 shrink-0 transition-transform duration-200/);
  const raw=await render(publicFixture('unstyled','on'));
  assert.doesNotMatch(raw,/ButtonText|GrayText|data-circuit-accordion-indicator/,'nonstock public branch unchanged');
});
