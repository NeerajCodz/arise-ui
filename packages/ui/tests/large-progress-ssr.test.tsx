import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Progress } from '../../../src/ui/components/large/progress';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';

const NativeLarge = Progress as React.ComponentType<React.ComponentProps<typeof Progress> & { variant?: string }>;
const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const byId=(markup:string,id:string)=>{
  const tags=[...markup.matchAll(/<(?:div|span|section)\b[^>]*>/g)].map(m=>m[0]).filter(x=>attr(x,'id')===id);
  assert.equal(tags.length,1,id);return tags[0];
};
const fillTag=(markup:string)=>{
  const fills=[...markup.matchAll(/<(?:div|span)\b[^>]*data-arise-progress-fill="true"[^>]*>/g)].map(m=>m[0]);
  assert.equal(fills.length,1,'native generated fill only');return fills[0];
};
const classes=(markup:string)=>[...markup.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"').split(/\s+/)).filter(Boolean);
const css=async(markup:string)=>(await compile('@theme { --spacing: .25rem; } @tailwind utilities;')).build([...new Set(classes(markup))]);
const rgb=(hex:string)=>{
  assert.match(hex,/^#[0-9a-f]{6}$/i,'opaque stock palette only');return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
};
const luminance=(c:number[])=>c.reduce((sum,n,i)=>{const v=n/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);},0);
const contrast=(a:number[],b:number[])=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

test('Large native stock rail distinguishes every opaque fraction from its quiet capsule',async()=>{
  const ratios:number[]=[];
  for(const variant of variants){
    const markup=renderToStaticMarkup(<NativeLarge id="rail" variant={variant} value={13} max={20} aria-label="Objective" getValueLabel={(v,m)=>v+' of '+m}/>);
    const root=byId(markup,'rail'),fill=fillTag(markup),rootCss=await css(root),fillCss=await css(fill);
    assert.equal(attr(root,'role'),'progressbar');
    assert.equal(attr(fill,'style'),'transform:translateX(-35%)');
    assert.match(fillCss,/background-color: var\(--lg-accent\);/);
    const palette=createVariantCssVariables(variant,'large'),accent=rgb(palette['--lg-accent']),original=rgb(palette['--lg-border']);
    const pairs=/background-color: color-mix\(in srgb,var\(--df-accent-foreground,var\(--lg-border,#475569\)\) 85%,var\(--lg-border,#475569\)\);/.test(rootCss);
    assert.ok(pairs||/background-color: var\(--lg-border\);/.test(rootCss),'actual compiled rail color');
    const paired=rgb(palette['--df-accent-foreground']);
    const quiet=pairs?original.map((n,i)=>Math.round(n*.15+paired[i]*.85)):original;
    const ratio=contrast(accent,quiet);ratios.push(ratio);
    assert.ok(ratio>=3,variant+' actual stock native fill/quiet rail '+ratio.toFixed(3)+':1');
    assert.match(rootCss,/:where\(&\)\s*\{\s*background-color: var\(--df-accent-foreground,var\(--lg-border,#475569\)\);\s*@supports \(color: color-mix\(in lab, red, red\)\)\s*\{\s*background-color: color-mix\(/,'weak stock rail with exact locked compiler fallback');
    assert.ok([[10,14,20],[28,28,34],[25,49,59]].every(back=>contrast(rgb(palette['--df-ring']),back)>=3),variant+' actual outside edge role');
  }
  assert.ok(Math.min(...ratios)>=3.5,'known opaque stock contrast margin');
  console.log('Large native stock fill/quiet minimum authored contrast '+Math.min(...ratios).toFixed(3)+':1');
});

test('Large native capsule retains exact range semantics, qualified one-pixel frame and existing transform-only cadence',async()=>{
  const samples=[{value:0,expected:'0',offset:'-100',state:'loading'},{value:13,expected:'13',offset:'-35',state:'loading'},{value:20,expected:'20',offset:'0',state:'complete'},{value:null,expected:undefined,offset:'-100',state:'indeterminate'},{value:13,indeterminate:true,expected:undefined,offset:'-100',state:'indeterminate'}];
  for(const sample of samples){
    const markup=renderToStaticMarkup(<NativeLarge id="rail" variant="default" value={sample.value} max={20} indeterminate={sample.indeterminate} aria-label="Objective" getValueLabel={(v,m)=>v+' of '+m}/>);
    const root=byId(markup,'rail'),fill=fillTag(markup);
    assert.deepEqual(['role','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','data-state','tabindex'].map(name=>attr(root,name)),['progressbar','0','20',sample.expected,sample.expected===undefined?undefined:sample.expected+' of 20',sample.state,undefined]);
    assert.equal(attr(fill,'data-state'),sample.state);
    assert.equal(attr(fill,'style'),'transform:translateX('+sample.offset+'%)');
  }
  const markup=renderToStaticMarkup(<NativeLarge id="rail" variant="default" value={13} max={20}/>);
  const rootCss=await css(byId(markup,'rail')),fillCss=await css(fillTag(markup));
  assert.match(rootCss,/:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 6\);/);
  assert.match(rootCss,/:where\(&\)\s*\{\s*border-radius: calc\(infinity \* 1px\);/);
  assert.match(rootCss,/:where\(&\)\s*\{\s*border-width: 1px;/);
  assert.match(rootCss,/:where\(&\)\s*\{\s*border-style: solid;/);
  assert.match(rootCss,/:where\(&\)\s*\{\s*border-color: var\(--df-ring,var\(--lg-border,#475569\)\);/);
  assert.match(rootCss,/@media \(forced-colors: active\)[\s\S]*background-color: Canvas;/);
  assert.match(rootCss,/@media \(forced-colors: active\)[\s\S]*border-color: CanvasText;/);
  assert.doesNotMatch(rootCss,/!important|forced-color-adjust: none/);
  assert.match(fillCss,/transition-property: transform, translate, scale, rotate;/);
  assert.match(fillCss,/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none;/);
  assert.match(fillCss,/@media \(forced-colors: active\)[\s\S]*transition-property: none;/);
  assert.doesNotMatch(fillCss,/transition-property: all;/);
});

test('Large caller host paint and prior native Slot/raw/semantic-soft/custom paths retain their contracts',async()=>{
  const Opaque=()=> <section id="opaque"><em>Opaque range owns paint</em></section>;
  const markup=renderToStaticMarkup(<main>
    <NativeLarge id="caller" variant="primary" value={13} max={20} className="h-8 rounded-md bg-[#112233] [border-width:3px] [border-color:#abcdef]" style={{backgroundColor:'#445566',borderColor:'#778899'}}/>
    <NativeLarge asChild value={13} max={20} className="h-7 rounded-lg bg-[#123456]" style={{backgroundColor:'#445566'}}><span id="slot" style={{backgroundColor:'#112233'}}><em>Caller range</em></span></NativeLarge>
    <NativeLarge asChild value={5} max={20}><Opaque /></NativeLarge>
    <NativeLarge asChild value={13} max={20}><span id="raw" dangerouslySetInnerHTML={{__html:'<i>Raw range</i>'}}/></NativeLarge>
    <NativeLarge id="soft" variant="success-soft" value={13} max={20}/>
    <NativeLarge id="custom" variant="operator-custom" value={13} max={20}/>
  </main>);
  const caller=byId(markup,'caller'),slot=byId(markup,'slot'),soft=byId(markup,'soft'),custom=byId(markup,'custom');
  assert.equal(attr(caller,'style'),'background-color:#445566;border-color:#778899');
  assert.equal(attr(slot,'style'),'background-color:#112233');
  assert.match(attr(caller,'class')??'',/h-8 rounded-md bg-\[#112233\] \[border-width:3px\] \[border-color:#abcdef\]/);
  assert.match(markup,/<em>Caller range<\/em>/);
  assert.match(markup,/<section[^>]*id="opaque"[^>]*><em>Opaque range owns paint<\/em><\/section>/);
  assert.match(markup,/<span[^>]*id="raw"[^>]*><i>Raw range<\/i><\/span>/);
  assert.equal([...markup.matchAll(/data-arise-progress-fill="true"/g)].length,4);
  for(const tag of [slot,soft,custom]) {
    assert.match(attr(tag,'class')??'',/bg-\[var\(--lg-border\)\]/);
    assert.doesNotMatch(attr(tag,'class')??'',/--df-accent-foreground|--df-ring/);
  }
  const compiled=await css(caller);
  assert.match(compiled,/background-color: #112233;/);
  assert.match(compiled,/border-width: 3px;/);
  assert.match(compiled,/border-color: #abcdef;/);
});
