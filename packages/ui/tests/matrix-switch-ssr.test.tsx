import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { Switch } from '../../../src/ui/components/matrix-grid/switch';

const opaque=['primary','secondary','neutral','inverse','accent','default','destructive','success','info','warning'] as const;
const gallery=['#0a0e14','#1c1c22','#19313b'];
const row=(html:string,tag:string)=>{
  const result=html.match(new RegExp('<'+tag+'\\b[^>]*>'))?.[0];
  assert.ok(result,'native '+tag+': '+html);
  return result;
};
const classes=(html:string,tag:string)=>(row(html,tag).match(/\bclass="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const render=(checked:boolean,props:Record<string,unknown>={})=>renderToStaticMarkup(React.createElement(Switch as React.ComponentType<any>,{checked,'aria-label':'Matrix signal',...props}));
function paint(utilities:string[],property:string,checked:boolean){
  const state=checked?'checked':'unchecked';
  const matches=utilities.flatMap(utility=>{
    const condition=utility.match(/data-\[state=(checked|unchecked)\]|\[data-state=(checked|unchecked)\]/);
    if(utility.startsWith('forced-colors:')||utility.startsWith('focus-visible:')||condition&&(condition[1]??condition[2])!==state)return [];
    const match=utility.match(new RegExp('(?:^|:)'+property+'-\\[var\\((--[\\w-]+)(?:,var\\(--[\\w-]+\\))?\\)\\]$'));
    return match?[{role:match[1],state:!!condition}]:[];
  });
  return matches.find(p=>p.state)??matches.at(-1);
}
function rgb(hex:string){
  assert.match(hex,/^#[0-9a-f]{6}$/i);
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
}
const lum=(values:number[])=>values.reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const contrast=(a:string,b:string)=>{const x=lum(rgb(a)),y=lum(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test('Matrix checked native pad has contrast against the actual unchanged opaque accent track',()=>{
  for(const variant of opaque){
    const html=render(true,{variant}),vars=createVariantCssVariables(variant,'matrix-grid');
    const track=paint(classes(html,'button'),'bg',true),pad=paint(classes(html,'span'),'bg',true);
    assert.ok(track&&pad,html);
    assert.equal(track.role,'--mg-accent','original checked track');
    const ratio=contrast(vars[track.role],vars[pad.role]);
    assert.ok(ratio>=3,variant+' checked native pad/track '+ratio.toFixed(3)+':1');
  }
});
test('Matrix off pad retains the original opaque track and both state edges qualify against the actual gallery backings',()=>{
  for(const variant of opaque){
    const vars=createVariantCssVariables(variant,'matrix-grid');
    for(const checked of [false,true]){
      const html=render(checked,{variant}),root=classes(html,'button'),thumb=classes(html,'span');
      const track=paint(root,'bg',checked),pad=paint(thumb,'bg',checked),edge=paint(root,'border',checked);
      assert.ok(track&&pad&&edge,html);
      assert.equal(track.role,checked?'--mg-accent':'--mg-surface','original state track');
      if(!checked){
        const ratio=contrast(vars[track.role],vars[pad.role]);
        assert.ok(ratio>=3,variant+' unchecked native pad/track '+ratio.toFixed(3)+':1');
        assert.equal(pad.role,variant==='primary'?'--df-accent-foreground':'--mg-text','narrow Primary only off repair');
      }
      for(const backing of gallery)assert.ok(contrast(vars[edge.role],backing)>=3,variant+' physical edge role against '+backing);
    }
  }
});
test('Matrix stock square native track and thumb preserve 44×24, 20px travel, native focus and quiet media',async()=>{
  const html=render(false,{'data-arise-switch-motion':'static'}),root=classes(html,'button'),thumb=classes(html,'span');
  for(const utility of ['h-6','w-11','[:where(&)]:rounded-none','[:where(&)]:border-2','transition-colors',
    'focus-visible:outline-solid','focus-visible:outline-2','focus-visible:outline-offset-2','focus-visible:outline-[color:var(--df-ring,var(--mg-accent))]',
    'motion-reduce:transition-none','forced-colors:transition-none','forced-colors:border-[ButtonText]','forced-colors:bg-[ButtonFace]','forced-colors:focus-visible:outline-[Highlight]'])
    assert.ok(root.includes(utility),'native square track '+utility);
  for(const utility of ['h-5','w-5','rounded-none','shadow-none','transition-transform','data-[state=checked]:translate-x-5','rtl:data-[state=checked]:-translate-x-5',
    'data-[state=unchecked]:translate-x-0','forced-colors:bg-[ButtonText]','forced-colors:data-[state=checked]:bg-[ButtonText]',
    'forced-colors:[forced-color-adjust:none]','forced-colors:shadow-none','motion-reduce:transition-none','forced-colors:transition-none'])
    assert.ok(thumb.includes(utility),'native square pad '+utility);
  assert.match(row(html,'button'),/data-arise-switch-motion="static"/);
  assert.doesNotMatch(html,/rounded-full|clip-path|cyber-shape|shadow-lg|<div/);
  const css=(await compile('@theme { --spacing: .25rem; } @tailwind utilities;')).build([...new Set([...root,...thumb])]);
  for(const pattern of [/height:\s*calc\(var\(--spacing\) \* 6\)/,/width:\s*calc\(var\(--spacing\) \* 11\)/,
    /height:\s*calc\(var\(--spacing\) \* 5\)/,/width:\s*calc\(var\(--spacing\) \* 5\)/,
    /border-width:\s*2px/,/border-radius:\s*0/,/:where\(/,/background-color:\s*var\(--df-accent-foreground\)/,
    /background-color:\s*var\(--mg-text\)/,/border-color:\s*var\(--df-ring,\s*var\(--mg-border\)\)/,
    /outline-color:\s*var\(--df-ring,\s*var\(--mg-accent\)\)/,/outline-width:\s*2px/,/outline-offset:\s*2px/,
    /@media \(forced-colors: active\)/,/outline-color:\s*Highlight/,/background-color:\s*ButtonFace/,/border-color:\s*ButtonText/,/background-color:\s*ButtonText/,
    /forced-color-adjust:\s*none/,/@media \(prefers-reduced-motion: reduce\)/,/transition-property:\s*none/])
    assert.match(css,pattern);
});
test('Matrix native form proxy, label, Slot and raw path do not replace caller content or native props',()=>{
  const stock=renderToStaticMarkup(<form><label htmlFor="matrix">Signal</label><Switch id="matrix" name="signal" value="enabled" required defaultChecked className="caller-track" style={{backgroundColor:'#112233'}} /></form>);
  assert.match(stock,/<label for="matrix">Signal<\/label>/);
  for(const pattern of [/type="button"/,/role="switch"/,/aria-checked="true"/,/aria-required="true"/,/id="matrix"/,/caller-track/,/style="background-color:#112233"/])
    assert.match(row(stock,'button'),pattern);
  for(const pattern of [/type="checkbox"/,/name="signal"/,/value="enabled"/,/\bchecked=""/,/\brequired=""/])assert.match(row(stock,'input'),pattern);
  assert.equal((stock.match(/<span\b/g)??[]).length,1);
  const slot=renderToStaticMarkup(React.createElement(Switch as React.ComponentType<any>,{asChild:true,className:'outside','aria-label':'Caller',effects:'off'},
    <button id="caller" type="button" className="inside">Caller content</button>));
  assert.equal((slot.match(/<button\b/g)??[]).length,1);
  assert.equal((slot.match(/<span\b/g)??[]).length,0);
  assert.match(slot,/<button[^>]*id="caller"[^>]*>Caller content<\/button>/);
  assert.match(row(slot,'button'),/role="switch"/);
  assert.deepEqual(new Set(classes(slot,'button')),new Set(['outside','inside']));
  const raw=render(false,{visualType:'unstyled',className:'caller-raw'});
  assert.deepEqual(classes(raw,'button'),['caller-raw']);
  assert.deepEqual(classes(raw,'span'),[]);
});
test('Matrix stock authored paint remains weak and caller classes/inline styles remain authoritative',async()=>{
  const caller='w-16 rounded-full border-4 bg-blue-500 data-[state=checked]:bg-red-500 focus-visible:outline-4';
  const html=render(true,{variant:'primary',effects:'off',className:caller,style:{backgroundColor:'#112233',outlineColor:'#445566'}});
  const root=classes(html,'button');
  assert.ok(root.join(' ').endsWith(caller),'caller string unchanged');
  assert.ok(!root.includes('w-11')&&!root.includes('focus-visible:outline-2'),'only displaced generated utilities removed');
  assert.match(row(html,'button'),/style="background-color:#112233;outline-color:#445566"/);
  assert.doesNotMatch(row(html,'button'),/\s(?:effects|variant|visualType|uiType|version|size)=/i);
  const css=(await compile('@theme { --spacing: .25rem; --color-blue-500: #3b82f6; --color-red-500: #ef4444; } @tailwind utilities;')).build(root);
  assert.match(css,/:where\(&\[data-state=checked\]\)/);
  assert.match(css,/:where\(&\[data-state=unchecked\]\)/);
  assert.match(css,/:where\(&\)/);
  assert.match(css,/background-color:\s*var\(--color-blue-500\)/);
  assert.match(css,/background-color:\s*var\(--color-red-500\)/);
  assert.match(css,/border-width:\s*4px/);
});
