import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { Badge } from '../../../src/ui/components/compact/badge';
import { Badge as PublicBadge } from '../../../src/ui/handlers/badge';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { resolveBadgePreview } from '../../../src/pages/showcases/data-display/badge-preview';

const opaque=['default','primary','secondary','accent','neutral','inverse','destructive','success','warning','info'] as const;
const theme='@theme { --spacing: .25rem; --color-white: #ffffff; --color-black: #000000; --color-green-500: #22c55e; --color-green-900: #14532d; --color-green-300: #86efac; --color-yellow-500: #eab308; --color-yellow-900: #713f12; --color-yellow-300: #fde047; } @tailwind utilities;';
const host=(html:string)=>{
  const tags=[...html.matchAll(/<div\b[^>]*>/g)].map(x=>x[0]).filter(x=>x.includes('id="compact-ink"'));
  assert.equal(tags.length,1,'actual native Compact Badge DIV');return tags[0];
};
const tokens=(html:string)=>(host(html).match(/\bclass="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const render=(props:React.ComponentProps<typeof Badge>={})=>renderToStaticMarkup(<Badge id="compact-ink" {...props}>Ready</Badge>);
const build=async(names:string[])=>(await compile(theme)).build([...new Set(names)]);
const rgb=(h:string)=>{assert.match(h,/^#[0-9a-f]{6}$/i,'known opaque color '+h);return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);};
const lum=(x:number[])=>x.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const ratio=(a:string,b:string)=>{const x=lum(rgb(a)),y=lum(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
function resolve(value:string,vars:Record<string,string>):string{
  const m=/^var\((--[\w-]+)(?:\s*,.*)?\)$/.exec(value.trim());
  if(m){const v=vars[m[1]]??({'--color-white':'#ffffff','--color-black':'#000000'} as Record<string,string>)[m[1]];assert.ok(v,'actual compiled paint '+m[1]);return resolve(v,vars);}
  assert.match(value,/^#[0-9a-f]{6}$/i);return value.toLowerCase();
}
async function paint(names:string[],prop:'color'|'background-color'){
  const filtered=names.filter(x=>prop==='color'?/text-(?:\[.*var\(--.*\)\]|white|black)$/.test(x):/bg-\[var\(--.*\)\]$/.test(x));
  const specific=filtered.find(x=>x.startsWith('data-[type=solid]:'));
  const actual=specific??filtered.at(-1);
  assert.ok(actual,'actual compiled native '+prop);
  const compiled=await build([actual]),matches=[...compiled.matchAll(new RegExp('^\\s*'+prop+':\\s*([^;]+);','gm'))];
  assert.equal(matches.length,1,actual+' '+prop);return matches[0][1];
}
test('Compact passive solid stock keeps its actual authored accent but small native text contrasts in every opaque palette',async()=>{
  const html=render({type:'solid',variant:'default'}),tag=host(html),names=tokens(html);
  assert.match(tag,/data-type="solid"/);assert.doesNotMatch(tag,/role=|tabindex=/);assert.match(html,/>Ready<\/div>$/);
  assert.ok(['font-bold','font-mono','h-6','px-3','text-xs','border','border-[var(--cp-accent)]'].every(x=>names.includes(x)));
  const bg=await paint(names,'background-color'),ink=await paint(names,'color');assert.equal(bg,'var(--cp-accent)');
  const failures=[];const results=[];
  for(const variant of opaque){const vars=createVariantCssVariables(variant,'compact');assert.equal(vars['--cp-accent'],vars['--df-accent']);const contrast=ratio(resolve(bg,vars),resolve(ink,vars));results.push(contrast);if(contrast<4.5)failures.push(variant+' '+contrast.toFixed(3)+':1');}
  console.log('Compact passive stock actual native minimum '+Math.min(...results).toFixed(3)+':1',failures);
  assert.deepEqual(failures,[],'actual small native text contrast');
});
test('Compact native public gallery solid route and explicit destructive stock preserve actual accent with readable text',async()=>{
  const failures:string[]=[];
  for(const palette of opaque){
    const preview=resolveBadgePreview('compact','solid',palette);
    const html=await renderPipeableToString(<VariantStyleProvider version="compact" variant={palette}><PublicBadge version="compact" id="compact-ink" type={preview.type} variant={preview.variant}>Ready</PublicBadge></VariantStyleProvider>,renderToPipeableStream);
    const tag=host(html),names=tokens(html);assert.match(tag,/data-type="solid"/);assert.doesNotMatch(tag,/role=|tabindex=/);
    const vars=createVariantCssVariables(palette,'compact'),bg=await paint(names,'background-color'),ink=await paint(names,'color');
    assert.equal(bg,'var(--cp-accent)');const c=ratio(resolve(bg,vars),resolve(ink,vars));if(c<4.5)failures.push(palette+' '+preview.variant+' '+c.toFixed(3)+':1');
  }
  console.log('Compact public native actual solid failures',failures);
  assert.deepEqual(failures,[],'actual lazy public native gallery label');
});
test('Compact passive stock supplied inline and caller utilities retain native paint ownership',async()=>{
  const style={backgroundColor:'#ddeeff',color:'#112233',borderWidth:3};
  const caller='text-[#123456] bg-[#abcdef] text-lg caller-owned';
  const html=render({type:'solid',variant:'primary',style,className:caller}),tag=host(html),names=tokens(html);
  assert.match(tag,/style="background-color:#ddeeff;color:#112233;border-width:3px"/,'actual native inline paint');
  assert.ok(names.join(' ').endsWith(caller));
  const css=await build(names);assert.match(css,/:where\(&\)\s*\{\s*color:\s*var\(--df-accent-foreground,var\(--cp-bg\)\);/,'weak stock native ink');
  assert.match(css,/color:\s*#123456;/);assert.match(css,/background-color:\s*#abcdef;/);
});
test('Compact passive repair does not re-own existing interactive/remove, semantic success/warning or other visual paths',()=>{
  for(const type of ['default','outline','ghost','inverse','contrast','soft','neutral','subtle','elevated','flat','tinted','link','disabled','unstyled'] as const)
    assert.ok(!tokens(render({type})).some(x=>x.includes('--df-accent-foreground')),type);
  for(const variant of ['success','warning','operator-custom','danger-soft'])assert.ok(!tokens(render({type:'solid',variant})).some(x=>x.includes('--df-accent-foreground')),variant);
  const interactive=render({type:'solid',onClick:()=>{}}),removable=render({type:'solid',removable:true,onRemove:()=>{}}),removeCallback=render({type:'solid',onRemove:()=>{}});
  assert.match(host(interactive),/role="button" tabindex="0"/);assert.match(removable,/<button type="button"[\s\S]*>Remove<\/span><\/button>/);assert.match(removeCallback,/<button type="button"[\s\S]*>Remove<\/span><\/button>/);
  for(const html of [interactive,removable,removeCallback])assert.ok(!tokens(html).some(x=>x.includes('--df-accent-foreground')));
});
