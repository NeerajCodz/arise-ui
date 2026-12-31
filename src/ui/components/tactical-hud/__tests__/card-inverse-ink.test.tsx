import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables, VariantStyleProvider } from '../../../core/variant-style-provider';
import { VARIANT_OPTIONS } from '../../../config/variants';
import { Card } from '../card';

function tag(markup:string, label:string) {
  const tags: string[] = markup.match(/<(?:div|section)\b[^>]*>/g) ?? [];
  const matches=tags.filter(value=>value.includes('data-case="'+label+'"'));
  assert.equal(matches.length,1,label+' native Card host');
  return matches[0];
}
function classes(tag:string) {
  const value=tag.match(/\bclass="([^"]*)"/)?.[1];assert.ok(value);
  return value.split(/\s+/);
}
async function actualCss(utilities:string[]) {
  const require=createRequire(import.meta.url);
  const base=readFileSync(require.resolve('tailwindcss/theme.css'),'utf8');
  const theme=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8').match(/@theme\s*\{[^}]*\}/)?.[0];assert.ok(theme);
  const compiler=await compile(base+'\n'+theme+'\n@tailwind utilities;');
  return compiler.build(utilities);
}
function ratio(a:string,b:string) {
  const luminance=(hex:string)=>{assert.match(hex,/^#[0-9a-f]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);};
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

test('actual Tactical inverse Card uses its opaque accent fill and a paired inherited ink in every opaque provider role', {timeout:30_000}, async()=>{
  const bad:string[]=[],soft:string[]=[];let emitted:string[]|undefined;
  for(const variant of VARIANT_OPTIONS) {
    const markup=await renderPipeableToString(<VariantStyleProvider variant={variant} version="tactical-hud">
      <PublicCard data-case="inverse" version="tactical-hud" type="inverse" variant={variant} effects="off"><h3>Telemetry</h3><p>Caller content</p></PublicCard>
    </VariantStyleProvider>,renderToPipeableStream);
    const native=tag(markup,'inverse'),cssClasses=classes(native);
    assert.match(native,/data-type="inverse"/);assert.doesNotMatch(native,/role=|tabindex=/);
    assert.doesNotMatch(markup,/arise-tactical-card-markings|data-tactical-(?:corner|pip)=/);
    assert.match(markup,/<h3>Telemetry<\/h3><p>Caller content<\/p>/);
    emitted??=cssClasses;assert.deepEqual(cssClasses,emitted,variant);
    const vars=createVariantCssVariables(variant,'tactical-hud');
    assert.equal(vars['--th-primary'],vars['--df-accent']);
    const paired=cssClasses.some(cls=>cls.includes('--df-accent-foreground'));
    const ink=vars[paired?'--df-accent-foreground':'--th-bg'], fill=vars['--th-primary'];
    const installed:Record<string,readonly [string,string]>={primary:['#06b6d4','#000000'],secondary:['#475569','#ffffff'],neutral:['#1e293b','#ffffff'],inverse:['#f8fafc','#000000']};
    if(/^#[\da-f]{6}$/i.test(fill)) {
      if(ratio(ink,fill)<4.5)bad.push(variant+':'+ratio(ink,fill).toFixed(3));
    }else {assert.match(fill,/^rgba\(/);soft.push(variant);}
    if(Object.hasOwn(installed,variant))assert.deepEqual([fill,vars['--df-accent-foreground']],installed[variant],'installed fixture exact stock pair');
  }
  assert.deepEqual(soft,['danger-soft','warning-soft','success-soft']);
  assert.deepEqual(bad,[],'opaque inverse Card inherited native ink must contrast by at least 4.5:1');
  assert.ok(emitted);
  const css=await actualCss(emitted);
  assert.match(css,/background-color:\s*var\(--th-primary\)/);
  assert.match(css,/color:\s*var\(--df-accent-foreground,var\(--th-bg\)\)/);
});

test('Tactical clickable inverse Card keeps the native fill on hover and its existing pointer/press semantics',async()=>{
  const native=tag(renderToStaticMarkup(<Card type="inverse" clickable data-case="hover"><span>Action</span></Card>),'hover');
  const list=classes(native);
  assert.match(native,/role="button" tabindex="0"/);
  for(const c of ['cursor-pointer','active:scale-[0.99]','transition-all','duration-400'])assert.ok(list.includes(c),c);
  const style=await actualCss(list);
  assert.doesNotMatch(style,/&:hover\s*\{[\s\S]*?background-color:\s*color-mix\(in oklab,var\(--th-primary\)/,'do not fade paired dark ink over an unknown outer backdrop');
  assert.ok(!list.includes('hover:bg-[var(--th-primary)]/5'));
});

test('Tactical inverse Card does not override actual caller-owned color utilities, styles, or native Slot content', async()=>{
  const child=<button type="button" data-case="child">Action</button>;
  const ordinary=tag(renderToStaticMarkup(<Card type="inverse" clickable className="text-[#123456] bg-[#abcdef] hover:bg-[#fedcba] text-lg underline" data-case="ordinary">{child}</Card>),'ordinary');
  const ordinaryList=classes(ordinary),ordinaryCss=await actualCss(ordinaryList);
  for(const t of ['text-lg','underline','hover:bg-[#fedcba]','active:scale-[0.99]'])assert.ok(ordinaryList.includes(t));
  assert.match(ordinaryCss,/color:\s*#123456;/);
  assert.match(ordinaryCss,/background-color:\s*#abcdef;/);
  assert.match(ordinaryCss,/background-color:\s*#fedcba;/);
  assert.doesNotMatch(ordinaryCss,/--df-accent-foreground|--th-primary\)?;/);
  const arbitrary=tag(renderToStaticMarkup(<Card type="inverse" className="[color:#224466] [background-color:#ddeeff] !text-[#123456] font-mono" data-case="arbitrary">Caller</Card>),'arbitrary');
  const arbitraryList=classes(arbitrary);
  assert.ok(arbitraryList.includes('[color:#224466]')&&arbitraryList.includes('[background-color:#ddeeff]')&&arbitraryList.includes('!text-[#123456]')&&arbitraryList.includes('font-mono'));
  assert.ok(!arbitraryList.some(c=>c.includes('--df-accent-foreground')||c.includes('--th-primary')));
  const slotMarkup=renderToStaticMarkup(<Card type="inverse" asChild className="font-bold text-lg" style={{backgroundColor:'#112233',borderWidth:3}}>
    <section data-case="slot" className="text-[#253746] bg-[#abcdef]" style={{backgroundColor:'#778899',color:'#334455'}}>{child}</section>
  </Card>);
  const slot=tag(slotMarkup,'slot'),slotList=classes(slot),slotCss=await actualCss(slotList);
  assert.ok(slotMarkup.startsWith('<section'));assert.ok(slotMarkup.endsWith('</button></section>'));
  assert.match(slot,/background-color:#778899/);assert.match(slot,/border-width:3px/);assert.match(slot,/color:#334455/);
  assert.doesNotMatch(slotMarkup,/arise-tactical-card-markings/);
  assert.match(slotCss,/color:\s*#253746;/);
  assert.doesNotMatch(slotCss,/--df-accent-foreground|--th-primary\)?;/);
  assert.ok(slotList.includes('font-bold')&&slotList.includes('text-lg'));
  const raw=renderToStaticMarkup(<Card type="inverse" dangerouslySetInnerHTML={{__html:'<p>Native caller raw content</p>'}}/>);
  assert.match(raw,/<p>Native caller raw content<\/p><\/div>$/);
  assert.doesNotMatch(raw,/arise-tactical-card-markings/);
});

test('inverse native browser role oracle rejects faded fill, same-fill text, nonnative host, and generated markings',async()=>{
  const {assertTacticalInversePair}=await import('../../../../../scripts/tactical-inverse-card-browser.mjs');
  const fill=[6,182,212,255],ink=[0,0,0,255];
  const valid={tag:'DIV',role:'button',tabIndex:'0',type:'inverse',variant:'primary',ref:'DIV',markers:0,filter:'none',opacity:'1',forced:false,clip:'none',fill,ink,glyphInk:ink,fillToken:fill,inkToken:ink};
  assert.ok(assertTacticalInversePair(valid,'primary',fill,ink,'actual stock')>=4.5);
  for(const bad of [{fill:[12,20,24,255]},{ink:fill,glyphInk:fill},{glyphInk:fill},{tag:'BUTTON'},{markers:8},{role:null},{ref:'SPAN'}]){
    assert.throws(()=>assertTacticalInversePair({...valid,...bad},'primary',fill,ink,'bad actual stock'),/inverse/);
  }
});
