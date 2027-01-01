import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { Badge } from '../../../src/ui/components/tactical-hud/badge';

const opaque = ['default','primary','secondary','neutral','accent','inverse','destructive','success','info','warning'] as const;
const theme = '@theme { --spacing: .25rem; --color-black: #000000; --color-white: #ffffff; --color-green-500: #22c55e; --color-green-900: #14532d; --color-green-300: #86efac; --color-yellow-500: #eab308; --color-yellow-900: #713f12; --color-yellow-300: #fde047; } @tailwind utilities;';
const host = (html:string) => {
  const matches = [...html.matchAll(/<div\b[^>]*>/g)].filter(([tag])=>tag.includes('id="badge-ink"'));
  assert.equal(matches.length,1,'actual native Badge DIV');
  return matches[0][0];
};
const classes = (html:string) => (host(html).match(/\bclass="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const render = (props:React.ComponentProps<typeof Badge>={})=>renderToStaticMarkup(<Badge id="badge-ink" effects="off" {...props}>Ready</Badge>);
const build = async (utilities:string[])=>(await compile(theme)).build([...new Set(utilities)]);
function resolveColor(value:string,vars:Record<string,string>):string {
  const variable=/^var\((--[\w-]+)(?:\s*,.*)?\)$/.exec(value.trim());
  if(variable){
    const key=variable[1];
    const token=vars[key]??({'--color-black':'#000000','--color-white':'#ffffff'} as Record<string,string>)[key];
    assert.ok(token,'actual emitted color role '+key);
    return resolveColor(token,vars);
  }
  if(/^#[\da-f]{3}$/i.test(value))return '#'+value.slice(1).split('').map(c=>c+c).join('');
  assert.match(value,/^#[\da-f]{6}$/i,'actual emitted opaque paint');
  return value.toLowerCase();
}
const luminance=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const ratio=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
function colorProperty(css:string,name:string){
  const matches=[...css.matchAll(new RegExp('^\\s*'+name+':\\s*([^;]+);','gm'))];
  assert.equal(matches.length,1,'actual compiler paint '+name+' '+css);
  return matches[0][1].trim();
}
const isInk=(name:string)=>/text-(?:\[.*var\(--.*\)\]|black|white)$/.test(name);
const isFill=(name:string)=>/bg-\[var\(--.*\)\]$/.test(name);
async function emittedPaint(names:string[],property:'color'|'background-color'){
  const candidates=names.filter(property==='color'?isInk:isFill);
  const semantic=candidates.find(token=>token.startsWith('data-[type=solid]:'));
  const actual=semantic??candidates.at(-1);
  assert.ok(actual,'actual native '+property+' utility');
  return colorProperty(await build([actual]),property);
}

test('Tactical stock filled and inverse native labels contrast on the actual opaque provider accent',async()=>{
  const failed:string[]=[];
  for(const type of ['solid','inverse'] as const){
    const html=render({type,variant:'default'});
    const root=host(html),names=classes(html);
    assert.match(root,new RegExp('data-type="'+type+'"'));
    assert.doesNotMatch(root,/role=|tabindex=|background-image=/);
    assert.match(html,/>Ready<\/div>$/);
    assert.ok(names.includes('font-bold')&&names.includes('h-6')&&names.includes('px-3')&&names.includes('text-xs'));
    const fill=await emittedPaint(names,'background-color'),ink=await emittedPaint(names,'color');
    assert.equal(fill,'var(--th-primary)','unchanged actual opaque stock accent');
    for(const variant of opaque){
      const tokens=createVariantCssVariables(variant,'tactical-hud');
      assert.equal(tokens['--th-primary'],tokens['--df-accent']);
      const contrast=ratio(resolveColor(ink,tokens),resolveColor(fill,tokens));
      if(contrast<4.5)failed.push(type+' '+variant+' '+contrast.toFixed(3)+':1');
    }
  }
  assert.deepEqual(failed,[],'actual opaque filled/inverse native label contrast');
});

test('Tactical explicit destructive solid keeps the actual danger fill and readable small label independent of the parent palette',async()=>{
  const names=classes(render({type:'solid',variant:'destructive'}));
  const fill=await emittedPaint(names,'background-color'),ink=await emittedPaint(names,'color');
  assert.equal(fill,'var(--th-danger)','unchanged semantic danger fill');
  for(const variant of opaque){
    const tokens=createVariantCssVariables(variant,'tactical-hud');
    const actualFill=resolveColor(fill,tokens),actualInk=resolveColor(ink,tokens);
    assert.equal(actualFill,'#ef4444');
    assert.ok(ratio(actualInk,actualFill)>=4.5,variant+' actual destructive small label '+ratio(actualInk,actualFill).toFixed(3)+':1');
  }
});

test('Tactical filled stock and danger ink remains weak while the original DIV, caller and removable content stay owned',async()=>{
  const callback=()=>{};
  const ref=React.createRef<HTMLDivElement>();
  const style={backgroundColor:'#ddeeff',color:'#112233',borderWidth:3};
  const caller='text-[#123456] bg-[#abcdef] text-lg font-mono caller-owned';
  for(const [type,variant] of [['solid','default'],['inverse','default'],['solid','destructive']] as const){
    const html=render({type,variant,ref,role:'status',className:caller,style,removable:true,onRemove:callback});
    const names=classes(html);
    assert.match(host(html),/role="status" tabindex="0"/);
    assert.match(host(html),/style="background-color:#ddeeff;color:#112233;border-width:3px"/);
    assert.ok(names.join(' ').endsWith(caller),'caller utilities unchanged');
    const css=await build(names);
    assert.match(css,/:where\(&\)\s*\{\s*color:\s*(?:var\(--df-accent-foreground,\s*var\(--th-bg\)\)|var\(--color-black\)|#000000)/,'weak stock label color');
    assert.match(css,/color:\s*#123456;/,'actual compiled ordinary caller ink');
    assert.match(css,/background-color:\s*#abcdef;/,'actual compiled caller fill');
    assert.match(html,/<button type="button"[^>]*>[\s\S]*stroke="currentColor"[\s\S]*>Remove<\/span><\/button>/);
    const interactive=render({type,variant,onClick:callback});
    assert.match(host(interactive),/role="button" tabindex="0"/,'existing interactive native DIV behavior');
    assert.doesNotMatch(interactive,/<button\b/,'ordinary interaction does not generate a remove control');
  }
});

test('Tactical explicit success/warning and all other legacy types keep their own paint and bracket ownership',()=>{
  for(const variant of ['success','warning'] as const){
    const names=classes(render({type:'solid',variant}));
    assert.ok(!names.some(c=>c.includes('--df-accent-foreground')||c==='[:where(&)]:text-black'));
    assert.ok(names.some(c=>c.startsWith('data-[type=solid]:bg-'))&&names.some(c=>c.startsWith('data-[type=solid]:text-')));
  }
  const semanticInverse=classes(render({type:'inverse',variant:'destructive'}));
  assert.ok(semanticInverse.includes('text-[var(--th-bg)]')&&semanticInverse.includes('text-[var(--th-danger)]'),'unrelated explicit inverse semantic path unchanged');
  for(const type of ['default','outline','neutral','soft','ghost','contrast','subtle','elevated','flat','tinted','link','disabled','unstyled'] as const){
    const html=render({type});
    assert.ok(!classes(html).some(c=>c.includes('--df-accent-foreground')||c==='[:where(&)]:text-black'),type);
    if(['default','outline','neutral','soft'].includes(type))assert.match(host(html),/background-image:[\s\S]*linear-gradient/);
  }
});
