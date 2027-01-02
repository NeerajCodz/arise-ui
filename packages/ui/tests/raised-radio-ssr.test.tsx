import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { RadioGroup, RadioGroupItem } from '../../../src/ui/components/raised/radio-group';
import { RadioGroup as PublicRadio, RadioGroupItem as PublicItem } from '../../../src/ui/handlers/radio-group';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const variants = ['default','primary','secondary','neutral','inverse','accent','destructive','success','info','warning'] as const;
const backings = ['#0a0e14','#1c1c22','#19313b'];
const attr = (tag:string,name:string) => tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const tag = (html:string,id:string) => {
  const found=[...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(row=>row[0]).filter(row=>attr(row.slice(0,row.indexOf('>')+1),'id')===id);
  assert.equal(found.length,1,'actual native button '+id);return found[0];
};
const classes=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(row=>row[1].replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"').split(/\s+/)).filter(Boolean);
const css=async(html:string)=>(await compile('@theme { --spacing: .25rem; --color-white: #fff; --color-red-500: #ef4444; --color-blue-500: #3b82f6; } @tailwind utilities;')).build([...new Set(classes(html))]);
const rgb=(h:string)=>{assert.match(h,/^#[0-9a-f]{6}$/i);return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const lum=(v:number[])=>v.reduce((s,x,i)=>s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
const contrast=(a:string,b:string)=>{const x=lum(rgb(a)),y=lum(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const item=(id:string,props:Record<string,unknown>={})=><RadioGroupItem {...{id,value:id,...props}}/>;
function direct(props:Record<string,unknown>={}) {
  return renderToStaticMarkup(<form><RadioGroup name="raised" required defaultValue="on" aria-label="Raised choices">
    <label htmlFor="on">On</label>{item('on',props)}<label htmlFor="off">Off</label>{item('off',props)}
    <label htmlFor="locked">Locked</label>{item('locked',{...props,disabled:true})}
  </RadioGroup></form>);
}

test('Raised opaque selected native dot keeps the original accent surface and at least 3:1 ink', async()=>{
  const results:number[]=[];
  for(const variant of variants){
    const html=direct({variant}),selected=tag(html,'on'),unselected=tag(html,'off'),compiled=await css(selected);
    const tokens=createVariantCssVariables(variant,'raised');
    assert.match(compiled,/background-color:\s*var\(--ra-accent\);/);
    const ink=/color:\s*var\(--df-accent-foreground(?:,[^)]+)?\);/.test(compiled)?tokens['--df-accent-foreground']:'#ffffff';
    assert.ok(ink!=='#ffffff'||compiled.includes('--color-white')||compiled.includes('--df-accent-foreground'),'actual selected native color utility');
    const ratio=contrast(tokens['--ra-accent'],ink);results.push(ratio);
    assert.ok(ratio>=3,variant+' actual native selected dot contrast '+ratio.toFixed(3)+':1');
    assert.match(selected,/role="radio" aria-checked="true"/);
    assert.match(selected,/<svg\b[^>]*class="[^"]*lucide-circle[^"]*"/);
    assert.doesNotMatch(unselected,/<svg\b/);
  }
  console.log('Raised native selected minimum authored ink '+Math.min(...results).toFixed(3)+':1');
});

test('Raised opaque selected and unselected native rims and focus have qualified roles',async()=>{
  const selectedRims:number[]=[],unselectedRims:number[]=[];
  const html=direct(),compiled=await css(html);
  const paired=/border-color:\s*var\(--df-ring,var\(--ra-border\)\);/.test(compiled);
  for(const variant of variants){
    const tokens=createVariantCssVariables(variant,'raised');
    for(const backing of backings){
      const chosen=paired?tokens['--df-ring']:tokens['--ra-accent'],other=paired?tokens['--df-ring']:tokens['--ra-border'];
      const on=contrast(chosen,backing),off=contrast(other,backing);selectedRims.push(on);unselectedRims.push(off);
      assert.ok(on>=3,variant+' selected rim '+on.toFixed(3)+':1');
      assert.ok(off>=3,variant+' unselected rim '+off.toFixed(3)+':1');
    }
  }
  assert.match(compiled,/outline-color:\s*var\(--df-ring,var\(--ra-accent\)\);/);
  assert.match(compiled,/outline-width:\s*2px;/);
  assert.match(compiled,/outline-offset:\s*2px;/);
  console.log('Raised minimum opaque outside rim '+Math.min(...selectedRims,...unselectedRims).toFixed(3)+':1');
});

test('Raised native stock geometry and ordinary raised press remain while reduced and forced are static',async()=>{
  const html=direct(),button=tag(html,'on'),compiled=await css(button);
  for(const pattern of [/display:\s*inline-grid/,/place-items:\s*center/,/height:\s*calc\(var\(--spacing\) \* 5\)/,/width:\s*calc\(var\(--spacing\) \* 5\)/,/border-radius:\s*4px/,/border-width:\s*2px/,/--tw-shadow:[^;]*2px 2px 0[^;]*var\(--ra-shadow\)/,/--tw-shadow:[^;]*1px 1px 0[^;]*var\(--ra-shadow\)/,/translate-x:\s*1px/,/translate-y:\s*1px/,/@media \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)/,/@media \(forced-colors: active\)/,/background-color:\s*ButtonFace/,/border-color:\s*ButtonText/,/color:\s*ButtonText/,/outline-color:\s*Highlight/,/forced-color-adjust:\s*none/,/--tw-shadow:\s*0 0 #0000/])
    assert.match(compiled,pattern);
  assert.match(html,/<form><div[^>]*role="radiogroup"[^>]*aria-required="true"/);
  assert.match(tag(html,'locked'),/data-disabled="" disabled=""/);
  assert.match(html,/<input(?=[^>]*name="raised")(?=[^>]*value="on")(?=[^>]*checked="")(?=[^>]*required="")/);
  assert.doesNotMatch(button,/clip-path|cyber-shape|data-state=checked\]:border-\[var\(--ra-accent\)/);
});

test('Raised public native Slot, raw and caller class/inline paths preserve ownership and form semantics',async()=>{
  const children=<form><PublicRadio version="raised" name="raised" required defaultValue="owned" aria-label="Raised">
    <label htmlFor="owned">Owned</label><PublicItem asChild value="owned" className="caller-out" style={{border:'3px solid red'}}><button id="owned" type="button" className="caller-in"><span data-owned="">Own</span></button></PublicItem>
    <PublicRadio.Item asChild value="raw"><button id="raw" type="button" dangerouslySetInnerHTML={{__html:'<i data-owned>Raw</i>'}}/></PublicRadio.Item>
    <PublicItem value="custom" id="custom" className="h-8 w-8 rounded-full border-4 border-red-500 bg-blue-500 data-[state=checked]:text-white focus-visible:outline-4" style={{borderColor:'red',padding:3}}/>
    <PublicItem value="disabled" id="disabled" disabled/>
  </PublicRadio></form>;
  const html=await renderPipeableToString(children,renderToPipeableStream,15_000,'Raised public lazy native SSR timed out');
  const owned=tag(html,'owned'),raw=tag(html,'raw'),custom=tag(html,'custom'),disabled=tag(html,'disabled');
  assert.match(owned,/role="radio" aria-checked="true"/);
  assert.match(owned,/caller-out/);assert.match(owned,/caller-in/);assert.match(owned,/border:3px solid red/);
  assert.match(owned,/<span data-owned="">Own<\/span>/);assert.doesNotMatch(owned,/<svg\b|data-state="checked"><svg/);
  assert.match(raw,/<i data-owned>Raw<\/i>/);
  assert.match(custom,/border-color:red;padding:3px/);
  for(const utility of ['h-8','w-8','rounded-full','border-4','border-red-500','bg-blue-500','data-[state=checked]:text-white','focus-visible:outline-4'])assert.ok(classes(custom).includes(utility),utility);
  assert.match(disabled,/data-disabled="" disabled=""/);
  assert.equal([...html.matchAll(/<input\b[^>]*type="radio"/g)].length,4);
  assert.match(html,/<input(?=[^>]*name="raised")(?=[^>]*value="owned")(?=[^>]*checked="")/);
});

test('Raised actual public stock lazy route uses weak default native paint but legacy visual and soft paths stay unchanged',async()=>{
  const markup=await renderPipeableToString(<form><PublicRadio version="raised" variant="primary" name="public" required defaultValue="stock">
    <PublicItem id="stock" value="stock" className="border-red-500 data-[state=checked]:text-white focus-visible:outline-4" />
    <PublicItem id="legacy" value="legacy" uiType="unstyled" className="legacy-caller" />
    <PublicItem id="soft" value="soft" variant="danger-soft" />
  </PublicRadio></form>,renderToPipeableStream,15_000,'Raised public default lazy SSR');
  const stock=tag(markup,'stock'),legacy=tag(markup,'legacy'),soft=tag(markup,'soft');
  const compiled=await css(stock);
  assert.match(compiled,/:where\(&\[data-state=checked\]\)/,'stock weak caller-overridable checked role');
  assert.match(compiled,/:where\(&\)/,'stock weak caller-overridable native edge');
  assert.match(compiled,/color:\s*var\(--df-accent-foreground,#ffffff\);/);
  assert.match(compiled,/border-color:\s*var\(--color-red-500\);/);
  assert.match(compiled,/outline-width:\s*4px;/);
  assert.doesNotMatch(stock,/\s(?:uiType|visualType|version|variant|size|effects)=/i);
  for(const row of [legacy,soft]){
    const c=classes(row);assert.ok(c.includes('data-[state=checked]:text-white')&&c.includes('border-[var(--ra-border)]')&&c.includes('active:translate-x-[1px]'));
    assert.ok(!c.some(k=>k.includes('--df-accent-foreground')||k.includes('--df-ring')));
  }
});

test('Raised direct explicit raw native HTML does not get a second generated child',async()=>{
  const element=<form><PublicRadio version="raised" name="own" required defaultValue="raw">
    <PublicItem id="own" value="raw" dangerouslySetInnerHTML={{__html:'<i data-own>Raw native</i>'}} />
  </PublicRadio></form>;
  const html=await renderPipeableToString(element,renderToPipeableStream,15_000,'Raised native raw lazy SSR');
  const native=tag(html,'own');
  assert.match(native,/role="radio" aria-checked="true"/);assert.match(native,/<i data-own>Raw native<\/i>/);assert.doesNotMatch(native,/<svg\b/);
  assert.match(html,/<input(?=[^>]*name="own")(?=[^>]*value="raw")(?=[^>]*checked="")/);
});
