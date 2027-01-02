import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Native from '../../../src/ui/components/tactical-hud/tabs';
import * as Public from '../../../src/ui/handlers/tabs';
import colorsConfig from '../../../src/ui/config/colors.json';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const tag=(html:string,id:string)=>{
  const tags=[...html.matchAll(/<[a-z][^>]*>/gi)].map(m=>m[0]).filter(t=>t.includes('data-tab-probe="'+id+'"'));
  assert.equal(tags.length,1,'one native '+id);return tags[0];
};
const attr=(t:string,name:string)=>t.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1];
const classes=(t:string)=>(attr(t,'class')??'').replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/).filter(Boolean);
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const variants=['default','primary','secondary','accent','neutral','inverse','info','success','warning','destructive'] as const;
const mirror=new Set(['primary','secondary','accent','neutral','inverse']);
const surfacePair='text-[color:var(--df-accent-foreground,var(--th-text))]';
const authoredInk='text-[color:var(--th-text)]';
const activePair='data-[state=active]:text-[color:var(--df-accent-foreground,var(--th-bg))]';
const fixture=(C:typeof Public|typeof Native,kind:string,effects:'on'|'off',type?:'button'|'submit'|'reset',props={})=>{
  const root=C===Public?{version:'tactical-hud',variant:kind,effects}:{};
  const leaf=C===Native?{variant:kind,effects}:{};
  return <C.Tabs defaultValue="a" activationMode="manual" {...root}>
    <C.TabsList data-tab-probe="list" {...leaf}>
      <C.TabsTrigger value="a" data-tab-probe="a" {...(type ? { type } : {})} {...leaf} {...props}>Core</C.TabsTrigger>
      <C.TabsTrigger value="locked" data-tab-probe="locked" disabled {...leaf}>Locked</C.TabsTrigger>
      <C.TabsTrigger value="b" data-tab-probe="b" {...leaf}>Log</C.TabsTrigger>
    </C.TabsList>
    <C.TabsContent value="a" data-tab-probe="panel-a" {...leaf}>Core body</C.TabsContent>
    <C.TabsContent value="b" data-tab-probe="panel-b" {...leaf}>Log body</C.TabsContent>
  </C.Tabs>;
};
const publicHtml=(variant:string,effects:'on'|'off',type?:'button'|'submit'|'reset',props={})=>render(
  <VariantStyleProvider variant={variant} version="tactical-hud">{fixture(Public,variant,effects,type,props)}</VariantStyleProvider>);
function linked(html:string,type='button'){
  const list=tag(html,'list'),a=tag(html,'a'),b=tag(html,'b'),locked=tag(html,'locked'),panel=tag(html,'panel-a');
  assert.equal(attr(list,'role'),'tablist');assert.equal(attr(list,'aria-orientation'),'horizontal');
  assert.equal(attr(a,'type'),type);assert.equal(attr(a,'role'),'tab');
  assert.equal(attr(a,'aria-selected'),'true');assert.equal(attr(b,'aria-selected'),'false');assert.match(locked,/ disabled=""/);
  assert.equal(attr(panel,'role'),'tabpanel');assert.equal(attr(a,'aria-controls'),attr(panel,'id'));
  assert.equal(attr(panel,'aria-labelledby'),attr(a,'id'));assert.ok(attr(a,'id'));
  return {list,a,b,panel};
}
function contrast(a:string,b:string){
  const lum=(v:string)=>{
    assert.match(v,/^#[0-9a-f]{6}$/i);
    return [1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255).reduce((n,c,i)=>n+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
  };
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
test('Tactical opaque public Tabs select readable native text and surface ink with distinct state paint',async()=>{
  for(const variant of variants){
    const html=await publicHtml(variant,'off'),{list,a,b,panel}=linked(html);
    const surface=mirror.has(variant)?surfacePair:authoredInk;
    for(const host of [list,a,b])assert.ok(classes(host).includes(surface),variant+' qualified surface role');
    assert.ok(classes(a).includes(activePair),variant+' actual selected native ink');
    assert.match(a,/data-tactical-tabs-trigger=""/);assert.match(b,/data-tactical-tabs-trigger=""/);
    assert.doesNotMatch(a,/transition-all|ring-offset-|text-\[var\(--th-bg\)\]/);
    const vars=createVariantCssVariables(variant,'tactical-hud');
    assert.ok(contrast(vars['--th-primary'],vars['--df-accent-foreground'])>=4.5);
    assert.ok(contrast(vars['--th-surface'],mirror.has(variant)?vars['--df-accent-foreground']:vars['--th-text'])>=4.5);
    assert.match(list,/background-image:/);assert.match(a,/background-image:/);assert.match(panel,/background-image:/);
    assert.match(a,/--corner:2px;--width:1px;--pip:0px/);
  }
});
test('native stock Tactical Tabpanel owns readable foreground against its actual mirrored surface',async()=>{
  // Existing gallery chrome inherits --docs-ink from ColorProvider's default
  // theme surface.foreground; the old native panel had only its variant bg.
  const config=colorsConfig.themes.find(t=>t.id===colorsConfig.defaults.theme);
  assert.ok(config);
  const [h,s0,l0]=config.colors[0].surface.foreground.split(' ').map(parseFloat),s=s0/100,l=l0/100,a=s*Math.min(l,1-l);
  const gallery='#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');}).join('');
  for(const variant of ['primary','accent','inverse']){
    const vars=createVariantCssVariables(variant,'tactical-hud');
    assert.ok(contrast(gallery,vars['--th-surface'])<4.5,'old inherited gallery label is unqualified');
    const {panel}=linked(await publicHtml(variant,'off'));
    assert.ok(classes(panel).includes(surfacePair),'actual native panel must own qualified surface ink');
    assert.ok(contrast(vars['--df-accent-foreground'],vars['--th-surface'])>=4.5);
    assert.ok(classes(panel).includes('focus-visible:ring-2')&&classes(panel).includes('arise-forced-focus'),'existing panel focus mechanism not changed');
  }
});

test('Tactical actual native rail is 2px and selected-only, with independent forced focus and finite decorative scale',async()=>{
  for(const [html,powered,nativeType] of [
    [renderToStaticMarkup(fixture(Native,'primary','on')),true,'button'],
    [renderToStaticMarkup(fixture(Native,'primary','off')),false,'button'],
    [await publicHtml('primary','on','button'),true,'button'],
    [await publicHtml('primary','off','submit'),false,'submit'],
    [await publicHtml('primary','on','reset',{animated:false}),false,'reset'],
  ] as const){
    const {a}=linked(html,nativeType),tokens=classes(a),css=(await compile('@theme { --spacing:.25rem; } @tailwind utilities;')).build(tokens);
    assert.ok(tokens.includes(activePair));assert.ok(tokens.includes('after:h-[2px]')&&tokens.includes('after:w-5'));
    assert.match(css,/height:\s*2px/);assert.match(css,/bottom:\s*5px/);
    assert.match(css,/pointer-events:\s*none/);
    assert.match(css,/&\[data-state="active"\][\s\S]*&::after[\s\S]*opacity:\s*100%/);
    assert.match(css,/forced-color-adjust:\s*none/);assert.match(css,/background-color:\s*CanvasText/);
    assert.match(css,/outline-color:\s*Highlight/);assert.match(css,/outline-offset:\s*-3px/);
    if(powered){
      assert.match(css,/&::after[\s\S]*transition-property:\s*scale/);
      assert.match(css,/transition-duration:\s*150ms/);
      assert.match(css,/prefers-reduced-motion: reduce/);assert.match(css,/forced-colors: active/);
    }else assert.doesNotMatch(css,/transition-property:\s*scale/);
    assert.doesNotMatch(css,/transition-property:\s*all|transition-property:\s*opacity|animation:/);
    assert.doesNotMatch(a,/__ariseTacticalNativeTabsType/);
  }
});
test('Tactical explicit nonstock and translucent/caller-owned native tabs retain original composition',async()=>{
  for(const variant of ['danger-soft','warning-soft','success-soft','custom']){
    const html=await publicHtml(variant,'on'),{a}=linked(html);
    assert.doesNotMatch(a,/data-tactical-tabs-trigger/);assert.ok(classes(a).includes('transition-all'));
  }
  for(const props of [{className:'caller-trigger after:bg-red-500'},{style:{color:'rebeccapurple'}},{uiType:'ghost'},{visualType:'submit'}]){
    const {a}=linked(await publicHtml('primary','on','submit',props),'submit');
    assert.doesNotMatch(a,/data-tactical-tabs-trigger/);assert.ok(classes(a).includes('transition-all'));
  }
  const raw=await render(<Public.Tabs version="tactical-hud" variant="primary" defaultValue="slot">
    <Public.TabsList asChild><section data-tab-probe="slot-list">
      <Public.TabsTrigger value="slot" asChild><button data-tab-probe="slot-tab">Own tab</button></Public.TabsTrigger>
      <Public.TabsTrigger value="raw" data-tab-probe="raw-tab" dangerouslySetInnerHTML={{__html:'<i>Raw</i>'}} />
    </section></Public.TabsList>
    <Public.TabsContent asChild value="slot"><section data-tab-probe="slot-panel">Own panel</section></Public.TabsContent>
    <Public.TabsContent value="raw" forceMount data-tab-probe="raw-panel">Retained</Public.TabsContent>
  </Public.Tabs>);
  assert.match(tag(raw,'slot-list'),/^<section /);assert.match(tag(raw,'slot-tab'),/^<button /);assert.match(tag(raw,'slot-panel'),/^<section /);
  assert.equal(attr(tag(raw,'slot-tab'),'aria-controls'),attr(tag(raw,'slot-panel'),'id'));
  assert.match(raw,/<i>Raw<\/i>/);assert.doesNotMatch(raw,/data-tactical-tabs-trigger/);
});
