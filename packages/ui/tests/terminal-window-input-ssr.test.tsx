import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Input } from '../../../src/ui/components/terminal-window/input';
import PublicInput from '../../../src/ui/handlers/input';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const variants=['default','neutral','primary','secondary','accent','inverse','success','warning','destructive','info'] as const;
const backings=[[10,14,20],[28,28,34],[25,49,59]];
const classes=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(row=>row[1].replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"').split(/\s+/)).filter(Boolean);
const css=async(html:string)=>(await compile('@theme { --spacing: .25rem; --color-red-500: #ef4444; --color-blue-500: #3b82f6; } @tailwind utilities;')).build([...new Set(classes(html))]);
const markup=(props:Record<string,unknown>={})=>renderToStaticMarkup(<form><label htmlFor="terminal">Command</label><Input id="terminal" name="command" placeholder="Enter text..." {...props}/></form>);
const input=(html:string)=>{const match=html.match(/<input\b[^>]*>/);assert.ok(match,'actual native input');return match[0];};
const rgb=(token:string)=>{
  const m=/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(token);assert.ok(m,token);
  const [h,s,l]=[Number(m[1]),Number(m[2])/100,Number(m[3])/100],a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))});
};
const lum=(rgb:number[])=>rgb.reduce((s,x,i)=>{x/=255;return s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0);
const contrast=(a:number[],b:number[])=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const mix=(a:number[],b:number[],alpha:number)=>a.map((x,i)=>Math.round(x*alpha+b[i]*(1-alpha)));

test('Terminal Window actual stock native placeholder uses an existing readable phosphor role on bundled backings',async()=>{
  const html=markup(),compiled=await css(html);
  const actualRole=/color:\s*var\(--tm-phosphor-muted-foreground\);/.test(compiled)?'--tm-phosphor-muted-foreground':'--tm-phosphor-dim';
  assert.ok(compiled.includes('color: var('+actualRole+')'),'actual emitted native placeholder color');
  const values:number[]=[];
  for(const variant of variants){
    const v=createVariantCssVariables(variant,'terminal-window'),source=rgb(v[actualRole]);
    for(const back of backings)for(const bg of [back,mix(rgb(v['--tm-phosphor']),back,.05)]){
      const ratio=contrast(source,bg);values.push(ratio);
      assert.ok(ratio>=4.5,variant+' actual authored native placeholder '+ratio.toFixed(3)+':1');
    }
  }
  assert.match(compiled,/:where\(&\)::placeholder\s*\{\s*color:\s*var\(--tm-phosphor-muted-foreground\);/);
  assert.match(compiled,/:where\(&\)::placeholder\s*\{\s*opacity:\s*100%;/);
  assert.match(input(html),/placeholder="Enter text\.\.\."/);
  console.log('Terminal Window actual authored placeholder min '+Math.min(...values).toFixed(3)+':1');
});

test('Terminal Window preserves original transparent 40px phosphor underline and native focus independent of rest paint',async()=>{
  const html=markup(),compiled=await css(html);
  for(const pattern of [/height:\s*calc\(var\(--spacing\) \* 10\)/,/border-radius:\s*0/,/border-bottom-width:\s*2px/,/border-top-width:\s*0/,/border-right-width:\s*0/,/border-left-width:\s*0/,/background-color:\s*transparent/,/color:\s*var\(--tm-phosphor\);/,/border-color:\s*color-mix\(in oklab, var\(--tm-phosphor\) 50%, transparent\)/])
    assert.match(compiled,pattern);
  const ratios:number[]=[];
  for(const variant of variants){
    const v=createVariantCssVariables(variant,'terminal-window'),ink=rgb(v['--tm-phosphor']);
    for(const bg of backings){const n=contrast(mix(ink,bg,.5),bg);ratios.push(n);assert.ok(n>=3,variant+' original authored underline '+n.toFixed(3)+':1');}
  }
  assert.match(compiled,/:where\(&:focus-visible\)\s*\{[^{}]*outline-width:\s*2px;/);
  assert.match(compiled,/:where\(&:focus-visible\)\s*\{\s*outline-offset:\s*2px;/);
  assert.match(compiled,/outline-color:\s*var\(--tm-phosphor\);/);
  assert.match(compiled,/outline-style:\s*solid/);
  console.log('Terminal Window original authored underside min '+Math.min(...ratios).toFixed(3)+':1');
});

test('Terminal Window stock native ordinary glow is scoped to ordinary media and forced roles stay native and quiet',async()=>{
  const ordinary=await css(markup()),quiet=await css(markup({effects:'off'}));
  assert.match(ordinary,/@media \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)/);
  assert.match(ordinary,/0 0 10px/);
  assert.doesNotMatch(quiet,/0 0 10px/);
  assert.match(ordinary,/@media \(forced-colors: active\)/);
  for(const pattern of [/forced-color-adjust:\s*none/,/background-color:\s*Field;/,/color:\s*FieldText;/,/border-bottom-color:\s*FieldText;/,/outline-color:\s*Highlight;/,/color:\s*FieldText;/])
    assert.match(ordinary,pattern);
  assert.ok(!classes(markup()).some(token=>token.includes('after:')||token.includes('::after')),'void native input must not receive synthetic content overlay');
  assert.doesNotMatch(ordinary,/&::after\s*\{/);
});

test('Terminal Window public stock text-like Input retains native type, label, name, value, invalid and caller ownership',async()=>{
  const node=<form><label htmlFor="native">Native terminal command</label>
    <PublicInput version="terminal-window" uiType="outline" htmlType="email" id="native" name="command" placeholder="Enter command..." defaultValue="owner@example.com" required aria-invalid={true}
      autoComplete="email" className="caller-input h-12 border-b-4 placeholder:text-red-500 focus-visible:outline-4" style={{color:'#112233',borderBottomColor:'red'}} />
    <PublicInput version="terminal-window" uiType="default" htmlType="password" id="pass" name="password" readOnly defaultValue="secret" />
  </form>;
  const html=await renderPipeableToString(node,renderToPipeableStream,15_000,'Terminal public Input lazy SSR');
  const native=input(html),all=[...html.matchAll(/<input\b[^>]*>/g)].map(x=>x[0]);
  for(const regex of [/type="email"/,/id="native"/,/name="command"/,/value="owner@example.com"/,/required=""/,/aria-invalid="true"/,/autoComplete="email"/i,/color:#112233;border-bottom-color:red/])
    assert.match(native,regex);
  assert.match(input(markup({invalid:true})),/data-invalid=""/);
  assert.match(html,/<label for="native">Native terminal command<\/label>/);assert.equal(all.length,2);
  assert.match(all[1],/type="password"/);assert.match(all[1],/readOnly=""/i);assert.match(all[1],/value="secret"/);
  for(const utility of ['caller-input','h-12','border-b-4','placeholder:text-red-500','focus-visible:outline-4'])assert.ok(classes(native).includes(utility),utility);
  const compiled=await css(native);
  assert.match(compiled,/:where\(&\)::placeholder/);
  assert.match(compiled,/color:\s*var\(--color-red-500\);/);
  assert.match(compiled,/border-bottom-width:\s*4px;/);
  assert.match(compiled,/outline-width:\s*4px;/);
});
test('Terminal stock default, filled, outline and underlined aliases are readable; raw and specialized native lanes keep their original classes',async()=>{
  for(const type of ['default','filled','outline','underlined']){
    const html=await renderPipeableToString(React.createElement(PublicInput as React.ComponentType<any>,{version:'terminal-window',uiType:type,htmlType:'text',name:'alias',placeholder:'Signal'}),renderToPipeableStream,15_000,'Terminal public alias SSR');
    assert.match(input(html),new RegExp('data-type="'+type+'"'));
    assert.match(await css(html),/color:\s*var\(--tm-phosphor-muted-foreground\);/);
  }
  for(const [htmlType,uiType] of [['text','unstyled'],['file','default'],['range','outline'],['date','filled'],['color','default'],['hidden','default']]){
    const html=await renderPipeableToString(React.createElement(PublicInput as React.ComponentType<any>,{version:'terminal-window',uiType,htmlType,name:'legacy',className:'caller-legacy'}),renderToPipeableStream,15_000,'Terminal specialized SSR');
    const tag=input(html),c=classes(tag);
    assert.match(tag,new RegExp('type="'+htmlType+'"'));
    assert.ok(c.includes('placeholder:text-[var(--tm-phosphor-dim)]')&&c.includes('caller-legacy'));
    assert.ok(!c.some(x=>x.includes('--tm-phosphor-muted-foreground')||x.includes('FieldText')));
  }
});
