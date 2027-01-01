import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { Switch } from '../../../src/ui/components/neon/switch';

const opaque = ['primary','secondary','neutral','inverse','accent','default','destructive','success','info','warning'] as const;
const gallery = ['#0a0e14','#1c1c22','#19313b'];
const row = (html:string, element:string) => {
  const result=html.match(new RegExp('<'+element+'\\b[^>]*>'))?.[0];
  assert.ok(result, 'native '+element+': '+html);
  return result;
};
const classes=(html:string,element:string)=>(row(html,element).match(/\bclass="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const render=(checked:boolean,props:Record<string,unknown>={})=>renderToStaticMarkup(React.createElement(Switch as React.ComponentType<any>,{
  checked, 'aria-label':'Signal', effects:'off', ...props,
}));
function paint(utilities:string[], property:string,checked:boolean) {
  const state=checked?'checked':'unchecked';
  const matches=utilities.flatMap(utility => {
    const stateMatch=utility.match(/data-\[state=(checked|unchecked)\]|\[data-state=(checked|unchecked)\]/);
    if (utility.startsWith('forced-colors:')||utility.startsWith('focus-visible:')||
      stateMatch&&(stateMatch[1]??stateMatch[2])!==state)return [];
    const match=utility.match(new RegExp('(?:^|:)'+property+'-\\[var\\((--[\\w-]+)(?:,var\\(--[\\w-]+\\))?\\)\\](?:/(\\d+))?$'));
    return match?[{role:match[1],alpha:match[2]?Number(match[2])/100:1,state:!!stateMatch}]:[];
  });
  return matches.find(p=>p.state)??matches.at(-1);
}
function rgb(hex:string) {
  assert.match(hex,/^#[0-9a-f]{6}$/i);
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
}
const lum=(rgb:number[])=>rgb.reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const contrast=(a:number[],b:number[])=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const blend=(color:number[],back:number[],alpha:number)=>color.map((v,i)=>v*alpha+back[i]*(1-alpha));
function token(vars:Record<string,string>,name:string):number[]{
  const value=vars[name];assert.ok(value,'known authored role '+name);
  const alias=value.match(/^var\((--[\w-]+)\)$/);
  return alias?token(vars,alias[1]):rgb(value);
}
test('Neon checked stock thumb remains distinguishable from the actual accent track across opaque provider pairs',()=>{
  for(const variant of opaque){
    const html=render(true),vars=createVariantCssVariables(variant,'neon');
    const fill=paint(classes(html,'button'),'bg',true),thumb=paint(classes(html,'span'),'bg',true);
    assert.ok(fill&&thumb,html);
    assert.equal(fill.role,'--ne-primary','original opaque checked track');
    assert.equal(fill.alpha,1);
    assert.equal(thumb.alpha,1);
    const ratio=contrast(token(vars,thumb.role),token(vars,fill.role));
    assert.ok(ratio>=3,variant+' checked pad/track '+ratio.toFixed(3)+':1');
  }
});
test('Neon unchecked stock thumb and continuous edge remain visible over the actual tinted track and bundled gallery backgrounds',()=>{
  for(const variant of ['default',...opaque.filter(v=>v!=='default')]){
    const html=render(false),vars=createVariantCssVariables(variant,'neon');
    const fill=paint(classes(html,'button'),'bg',false),thumb=paint(classes(html,'span'),'bg',false),edge=paint(classes(html,'button'),'border',false);
    assert.ok(fill&&thumb,html);
    assert.equal(fill.role,'--ne-primary','original off tint');
    assert.equal(fill.alpha,.2);
    assert.equal(thumb.alpha,1);
    for(const background of gallery){
      const back=rgb(background),track=blend(token(vars,fill.role),back,fill.alpha);
      const ratio=contrast(token(vars,thumb.role),track);
      assert.ok(ratio>=3,variant+' off pad/tinted '+background+' '+ratio.toFixed(3)+':1');
      assert.ok(edge&&edge.alpha===1,'visible native tube edge');
      assert.ok(contrast(token(vars,edge.role),back)>=3,variant+' tube edge against '+background);
    }
  }
});
test('Neon native square tube retains 44×24 control, contained 16px pad and quiet native keyboard focus in reduced and forced media',async()=>{
  const html=render(false,{effects:'on', 'data-arise-switch-motion':'static'}),root=classes(html,'button'),thumb=classes(html,'span');
  for(const name of ['h-6','w-11','[:where(&)]:rounded-none','[:where(&)]:border-2','transition-colors','motion-reduce:transition-none','forced-colors:transition-none','focus-visible:ring-2','forced-colors:focus-visible:outline-solid','forced-colors:focus-visible:outline-2','forced-colors:focus-visible:outline-offset-2','forced-colors:focus-visible:outline-[Highlight]'])
    assert.ok(root.includes(name),'square native root '+name);
  for(const name of ['h-4','w-4','ms-0.5','rounded-none','data-[state=checked]:translate-x-5','rtl:data-[state=checked]:-translate-x-5','transition-transform','motion-reduce:transition-none','forced-colors:transition-none','forced-colors:bg-[ButtonText]','forced-colors:data-[state=checked]:bg-[ButtonText]','forced-colors:[forced-color-adjust:none]'])
    assert.ok(thumb.includes(name),'contained native thumb '+name);
  assert.match(row(html,'button'),/data-arise-switch-motion="static"/);
  assert.doesNotMatch(html,/rounded-full|clip-path|cyber-shape|before:|after:/);
  const css=(await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;')).build([...new Set([...root,...thumb])]);
  for(const pattern of [/height:\s*calc\(var\(--spacing\) \* 6\)/,/width:\s*calc\(var\(--spacing\) \* 11\)/,
    /border-width:\s*2px/,/border-radius:\s*0/,/:where\(/,/background-color:\s*var\(--ne-choice-selected-foreground\)/,
    /background-color:\s*var\(--ne-text-primary\)/,/border-color:\s*var\(--df-ring,\s*var\(--ne-primary\)\)/,
    /@media \(forced-colors: active\)/,/outline-color:\s*Highlight/,/outline-width:\s*2px/,/outline-offset:\s*2px/,
    /background-color:\s*ButtonFace/,/border-color:\s*ButtonText/,/background-color:\s*ButtonText/,/forced-color-adjust:\s*none/,
    /@media \(prefers-reduced-motion: reduce\)/,/transition-property:\s*none/,/--tw-shadow:\s*0 0 #0000/]) assert.match(css,pattern);
  for(const effects of [false,'off'])assert.doesNotMatch(render(false,{effects}),/shadow-\[0_0_10px/);
  for(const effects of [true,'on'])assert.match(render(false,{effects}),/shadow-\[0_0_10px/);
});
test('Neon stock native association and form proxy remain real; caller Slot and unstyled paths own their content and paint',()=>{
  const stock=renderToStaticMarkup(<form><label htmlFor="signal">Signal</label><Switch id="signal" name="signal" value="yes" required defaultChecked effects="off" className="caller-ink bg-blue-500 rounded-full border-4" style={{backgroundColor:'#112233',borderRadius:8}} /></form>);
  assert.match(stock,/<label for="signal">Signal<\/label>/);
  const root=row(stock,'button'),proxy=row(stock,'input');
  for(const pattern of [/type="button"/,/role="switch"/,/aria-checked="true"/,/aria-required="true"/,/id="signal"/,/caller-ink bg-blue-500 rounded-full border-4/,/style="background-color:#112233;border-radius:8px"/])
    assert.match(root,pattern);
  for(const pattern of [/type="checkbox"/,/name="signal"/,/value="yes"/,/\bchecked=""/,/\brequired=""/])assert.match(proxy,pattern);
  assert.equal((stock.match(/<span\b/g)??[]).length,1);
  const slot=renderToStaticMarkup(<Switch asChild className="owner-outside" aria-label="Raw" effects="on"><button id="caller" type="button" className="owner-inside">Caller content</button></Switch>);
  assert.equal((slot.match(/<button\b/g)??[]).length,1);
  assert.equal((slot.match(/<span\b/g)??[]).length,0);
  assert.match(slot,/<button[^>]*id="caller"[^>]*>Caller content<\/button>/);
  assert.match(row(slot,'button'),/role="switch"/);
  assert.deepEqual(new Set(classes(slot,'button')),new Set(['owner-outside','owner-inside']));
  const raw=render(false,{visualType:'unstyled',className:'caller-raw'});
  assert.deepEqual(classes(raw,'button'),['caller-raw']);
  assert.deepEqual(classes(raw,'span'),[]);
});

test('Neon stock preserves caller utilities and lower-specificity authored state paint',async()=>{
  const caller='pr-2 pr-5 w-16 rounded-full border-4 bg-blue-500 data-[state=checked]:bg-red-500 focus-visible:ring-4';
  const html=render(true,{className:caller,style:{backgroundColor:'#112233',outlineColor:'#445566'}});
  const root=classes(html,'button');
  assert.ok(root.join(' ').endsWith(caller),'caller string remains unchanged');
  assert.ok(!root.includes('w-11')&&!root.includes('focus-visible:ring-2'),'only displaced generated utilities removed');
  assert.match(row(html,'button'),/style="background-color:#112233;outline-color:#445566"/);
  const css=(await compile('@theme { --spacing: 0.25rem; --color-blue-500: #3b82f6; --color-red-500: #ef4444; } @tailwind utilities;')).build(root);
  assert.match(css,/:where\(&\[data-state=checked\]\)/,'stock state selector has zero specificity');
  assert.match(css,/:where\(&\[data-state=unchecked\]\)/,'stock off selector has zero specificity');
  assert.match(css,/:where\(&\)/,'stock shape and paint retain weak native defaults');
  assert.match(css,/background-color:\s*var\(--color-blue-500\)/);
  assert.match(css,/background-color:\s*var\(--color-red-500\)/);
  assert.match(css,/border-width:\s*4px/);
});
