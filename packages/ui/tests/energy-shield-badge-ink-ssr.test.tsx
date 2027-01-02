import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import PublicBadge from '../../../src/ui/handlers/badge';
import { Badge } from '../../../src/ui/components/energy-shield/badge';
import { VariantStyleProvider, createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const stock = ['default','primary','secondary','accent','neutral','inverse','info'] as const;
const theme = '@theme { --spacing: .25rem; --color-white: #ffffff; --color-black: #000000; --color-green-500: #22c55e; --color-green-900: #14532d; --color-green-300: #86efac; --color-yellow-500: #eab308; --color-yellow-900: #713f12; --color-yellow-300: #fde047; } @tailwind utilities;';
const host = (html:string) => {
  const tags=[...html.matchAll(/<div\b[^>]*>/g)].map(m=>m[0]).filter(tag=>tag.includes('id="energy-badge"'));
  assert.equal(tags.length,1,'actual native Energy Shield Badge DIV');return tags[0];
};
const classes=(html:string)=>(host(html).match(/\bclass="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const build=async (names:string[]) => (await compile(theme)).build([...new Set(names)]);
const render=(props:React.ComponentProps<typeof Badge>={})=>renderToStaticMarkup(<Badge id="energy-badge" {...props}>New</Badge>);
function rgb(value:string){
  if(/^#[0-9a-f]{6}$/i.test(value))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255);
  const hsl=/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);
  assert.ok(hsl,'authored opaque color '+value);
  const [h,s,l]=hsl.slice(1).map(Number),L=l/100,A=s/100*Math.min(L,1-L);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return L-A*Math.max(-1,Math.min(k-3,9-k,1));});
}
const luminance=(color:string)=>rgb(color).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const ratio=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
function resolve(value:string,tokens:Record<string,string>){
  const key=/^var\((--[\w-]+)(?:,\s*[^)]+)?\)$/.exec(value);
  if(key){assert.ok(tokens[key[1]],'existing actual provider token '+key[1]);return tokens[key[1]];}
  return value;
}
async function emitted(names:string[],property:'color'|'background-color'){
  const candidates=names.filter(name=>property==='color'?/text-\[(?:color:)?var\(--(?:es-plasma-2|df-primary-foreground)[^\]]*\)\]$/.test(name):/bg-\[var\(--es-plasma-2\)\]$/.test(name));
  const candidate=candidates.find(name=>!name.startsWith('forced-colors:'));
  assert.ok(candidate,'real native stock '+property+' utility');
  const css=await build([candidate]);const match=new RegExp('(?:^|\\n)\\s*'+property+':\\s*([^;]+);').exec(css);
  assert.ok(match,'actual compiler '+property);return match[1];
}
test('Energy Shield native passive Solid badge uses paired ink against its actual fixed plasma fill',async()=>{
  const failures:string[]=[];const ratios:number[]=[];
  for(const variant of stock){
    const markup=await renderPipeableToString(<VariantStyleProvider version="energy-shield" variant={variant}>
      <PublicBadge id="energy-badge" version="energy-shield" type="solid" variant={variant as 'default'}>New</PublicBadge>
    </VariantStyleProvider>,renderToPipeableStream);
    const root=host(markup),names=classes(markup);
    assert.match(root,/data-type="solid" data-size="md"/);
    assert.doesNotMatch(root,/role=|tabindex=/);
    assert.match(markup,/>New<\/div>/);
    assert.ok(['font-bold','h-6','px-3','text-xs','border'].every(name=>names.includes(name)));
    assert.ok(names.includes('border-[var(--es-plasma-1)]')||names.includes('[:where(&)]:border-[color:var(--es-plasma-1)]'));
    const tokens=createVariantCssVariables(variant,'energy-shield');
    assert.equal(tokens['--es-plasma-2'],'hsl(164 100% 63%)');
    assert.equal(tokens['--df-primary-foreground'],'hsl(0 0% 0%)');
    const fill=resolve(await emitted(names,'background-color'),tokens);
    const ink=resolve(await emitted(names,'color'),tokens);
    assert.equal(fill,'hsl(164 100% 63%)','authored fixed mint face preserved');
    const measured=ratio(fill,ink);ratios.push(measured);
    if(measured<4.5)failures.push(variant+' '+measured.toFixed(3)+':1');
  }
  assert.deepEqual(failures,[],'actual passive native solid label contrast');
  const names=classes(render({type:'solid',variant:'default'})),css=await build(names);
  assert.match(css,/:where\(&\)\s*\{\s*background-color: var\(--es-plasma-2\);/);
  assert.match(css,/:where\(&\)\s*\{\s*color: var\(--df-primary-foreground,\s*#000000\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-color: var\(--es-plasma-1\);/);
  assert.match(css,/@media \(forced-colors: active\)[\s\S]*border-color: CanvasText;/);
  assert.match(css,/@media \(forced-colors: active\)[\s\S]*background-color: Canvas;/);
  assert.match(css,/@media \(forced-colors: active\)[\s\S]*color: CanvasText;/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none;/);
  assert.doesNotMatch(css,/transition-property: all;/);
  console.log('Energy Shield passive stock label minimum authored ink '+Math.min(...ratios).toFixed(3)+':1');
});
test('Energy Shield passive Solid stock ink yields to native caller fill, text and inline styles',async()=>{
  const caller='text-[#123456] bg-[#abcdef] h-8 caller-owned';
  const markup=render({type:'solid',variant:'default',className:caller,style:{color:'#112233',backgroundColor:'#ddeeff',borderWidth:3}});
  assert.match(host(markup),/style="color:#112233;background-color:#ddeeff;border-width:3px"/);
  assert.ok(classes(markup).join(' ').endsWith(caller));
  assert.doesNotMatch(host(markup),/role=|tabindex=/);
  const css=await build(classes(markup));assert.match(css,/background-color: #abcdef;/);assert.match(css,/color: #123456;/);
  const ref=React.createRef<HTMLDivElement>();
  const hostRender=(Badge as unknown as {render(props:React.ComponentProps<typeof Badge>,ref:React.Ref<HTMLDivElement>):React.ReactElement<{ref?:React.Ref<HTMLDivElement>}>}).render;
  assert.equal(hostRender({type:'solid',children:'New'},ref).props.ref,ref);
});
test('Energy Shield semantic, other structure, caller-interactive and raw legacy paint remains owned',()=>{
  const mark='[:where(&)]:text-[color:var(--df-primary-foreground,#000000)]';
  for(const variant of ['destructive','success','warning','danger-soft','warning-soft','success-soft','custom','outline']){
    const names=classes(render({type:'solid',variant}));
    assert.ok(names.includes('text-[var(--es-plasma-2)]')&&!names.includes(mark),variant);
    if(['destructive','success','warning'].includes(variant))assert.ok(names.some(c=>c.startsWith('data-[type=solid]:bg-'))&&names.some(c=>c.startsWith('data-[type=solid]:text-')));
  }
  for(const type of ['default','outline','ghost','inverse','contrast','soft','neutral','subtle','elevated','flat','tinted','link','disabled','unstyled'] as const){
    assert.ok(!classes(render({type})).includes(mark),type);
  }
  for(const props of [{interactive:true},{onClick:()=>{}},{removable:true},{role:'status'},{tabIndex:0}]){
    assert.ok(!classes(render({type:'solid',...props})).includes(mark));
  }
  const raw=(Badge as unknown as {render(props:React.ComponentProps<typeof Badge>,ref:null):React.ReactElement<{className:string,dangerouslySetInnerHTML?:{__html:string}}>}).render({type:'solid',dangerouslySetInnerHTML:{__html:'<i>raw</i>'}},null);
  assert.ok(raw.props.className.includes('text-[var(--es-plasma-2)]')&&!raw.props.className.includes(mark));
  assert.equal(raw.props.dangerouslySetInnerHTML?.__html,'<i>raw</i>');
});
