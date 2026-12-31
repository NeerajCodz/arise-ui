import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import { renderToPipeableStream,renderToStaticMarkup } from 'react-dom/server';
import { useContext,type ReactElement } from 'react';
import { Checkbox } from '../../index';
import { Checkbox as DefaultCheckbox,type CheckboxProps as DefaultCheckboxProps } from '../../components/default/checkbox';
import { ColorProvider,ColorContext } from '../../providers/ColorProvider';
import { VariantStyleProvider } from '../variant-style-provider';
import { renderPipeableToString } from './render-pipeable';
import { assertDefaultMarkerPixels,assertDefaultMarkerQuietGuard,forcedMixedStrokeClip } from '../../../../scripts/default-checkbox-mark-browser.mjs';

const require=createRequire(import.meta.url);
const baseTheme=readFileSync(require.resolve('tailwindcss/theme.css'),'utf8');
const galleryTheme=readFileSync(new URL('../../../index.css',import.meta.url),'utf8').match(/@theme\s*\{[^}]*\}/)?.[0];
assert.ok(galleryTheme,'actual gallery Tailwind theme');
const cssFor=async(classes:string[]) => (await compile(baseTheme+'\n'+galleryTheme+'\n@tailwind utilities;')).build(classes);
const renderLazy=(node:ReactElement)=>renderPipeableToString(node,renderToPipeableStream,15_000,'public Default Checkbox SSR timed out');
const attrs=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes=(tag:string)=>attrs(tag,'class')?.split(/\s+/)??[];
const root=(html:string)=>{const tag=html.match(/<button\b[^>]*>/)?.[0];assert.ok(tag,'native public Checkbox button');return tag;};
const markTags=(html:string)=>Array.from(html.matchAll(/<svg\b[^>]*>/g),m=>m[0]);
const variants=['default','success','warning','destructive','neutral'] as const;

function luminance(color:string) {
  let rgb:number[];
  if(/^#[0-9a-f]{6}$/i.test(color))rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
  else {
    const m=color.match(/^hsl\(([-\d.]+)\s+([\d.]+)%\s+([\d.]+)%\)$/);
    assert.ok(m,'known opaque color: '+color);
    const h=((Number(m[1])%360+360)%360)/60,s=Number(m[2])/100,l=Number(m[3])/100,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),k=l-c/2;
    rgb=(h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x]).map(v=>v+k);
  }
  const [r,g,b]=rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a:string,b:string){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function PaletteProbe(){
  const vars=useContext(ColorContext)?.variables;
  return <i data-actual-accent={vars?.['--df-accent']} data-actual-ink={vars?.['--df-accent-foreground']}/>;
}

test('public ordinary Default Checkbox selects the actual ancestor-owned check or mixed SVG, never a self-state selector',async()=>{
  for(const checked of [false,true,'indeterminate'] as const)for(const disabled of [false,true]){
    const html=await renderLazy(<form>
      <label htmlFor="default-mark">Confirm</label>
      <Checkbox version="default" id="default-mark" defaultChecked={checked} disabled={disabled} name="confirm" value="yes" required/>
    </form>);
    const tag=root(html),state=checked==='indeterminate'?'indeterminate':checked?'checked':'unchecked';
    assert.equal(attrs(tag,'type'),'button');
    assert.equal(attrs(tag,'role'),'checkbox');
    assert.equal(attrs(tag,'aria-checked'),checked==='indeterminate'?'mixed':String(checked));
    assert.equal(attrs(tag,'data-state'),state);
    assert.equal(attrs(tag,'aria-required'),'true');
    assert.equal(attrs(tag,'disabled'),disabled?'':undefined);
    assert.match(html,/<label for="default-mark">/);
    const native=html.match(/<input\b[^>]*>/)?.[0];
    assert.ok(native);assert.equal(attrs(native,'type'),'checkbox');assert.equal(attrs(native,'name'),'confirm');
    assert.equal(attrs(native,'required'),'');assert.equal(attrs(native,'value'),'yes');
    assert.equal(attrs(native,'checked'),checked===true?'':undefined);
    assert.equal(attrs(native,'disabled'),disabled?'':undefined);
    const markers=markTags(html);
    if(!checked){
      assert.equal(markers.length,0,'unchecked native Checkbox has no generated mark');
      continue;
    }
    const indicator=html.match(/<span\b[^>]*data-state="[^"]+"[^>]*>/)?.[0];
    assert.ok(indicator,'actual state-bearing Indicator span');
    assert.equal(attrs(indicator,'data-state'),state);
    assert.ok(classes(indicator).includes('group/choice-indicator'),'named state-bearing ancestor is required');
    assert.equal(markers.length,2,'ordinary Check and Minus preserved');
    for(const [index,expected] of ['checked','indeterminate'].entries()){
      const marker=markers[index],tokens=classes(marker);
      assert.equal(attrs(marker,'data-state'),undefined,'SVG never owns Radio/Checkbox state');
      assert.equal(attrs(marker,'aria-hidden'),'true','generated decoration must stay hidden from AT');
      assert.ok(tokens.includes(index===0?'lucide-check':'lucide-minus'));
      assert.ok(tokens.includes('hidden'));
      assert.ok(tokens.includes('group-data-[state='+expected+']/choice-indicator:block'));
      const css=await cssFor(tokens);
      assert.match(css,/\.hidden\s*\{\s*display:\s*none;/);
      assert.ok(css.includes('&:is(:where(.group\\/choice-indicator)[data-state="'+expected+'"] *) {\n    display: block;'),
        'locked CSS must match ancestor state rather than nonexistent SVG self-state');
      assert.doesNotMatch(css,/&\[data-state="(?:checked|indeterminate)"\]\s*\{\s*display:\s*block;/,
        'self selector can never expose this SVG');
    }
  }
});

test('ordinary Default checked accent fills use the paired role with actual Cyan and scoped opaque variants',async()=>{
  const paired='data-[state=checked]:text-(color:--df-accent-foreground)';
  const actual=await renderLazy(<ColorProvider defaultTheme="cyan"><PaletteProbe/><Checkbox version="default" defaultChecked/></ColorProvider>);
  const probe=actual.match(/<i\b[^>]*>/)?.[0];assert.ok(probe);
  const accent=attrs(probe,'data-actual-accent'),ink=attrs(probe,'data-actual-ink');assert.ok(accent&&ink);
  assert.ok(contrast(ink,accent)>=4.5,'actual global Cyan semantic role contrast');
  assert.ok(classes(root(actual)).includes(paired),'public checked button uses paired role');
  for(const variant of variants){
    const markup=await renderLazy(<VariantStyleProvider version="default" variant={variant}>
      <Checkbox version="default" variant={variant} defaultChecked/>
    </VariantStyleProvider>);
    const vars=Object.fromEntries(Array.from(markup.matchAll(/(--df-[\w-]+):([^;"]+)/g),m=>[m[1],m[2]]));
    assert.ok(classes(root(markup)).includes(paired),variant);
    assert.ok(contrast(vars['--df-accent-foreground'],vars['--df-accent'])>=4.5,variant+' opaque selected pair');
  }
  for(const visualType of ['default','solid','tinted','future-fallback'] as const){
    const tag=root(renderToStaticMarkup(<DefaultCheckbox defaultChecked visualType={visualType as DefaultCheckboxProps['visualType']}/>));
    const tokens=classes(tag);assert.ok(tokens.includes(paired),visualType);
    const css=await cssFor(tokens);
    assert.match(css,/&\[data-state="checked"\]\s*\{\s*background-color:\s*var\(--df-accent\)/,visualType);
    assert.match(css,/&\[data-state="checked"\]\s*\{\s*color:\s*var\(--df-accent-foreground\)/,visualType);
    assert.doesNotMatch(css,/&\[data-state="checked"\]\s*\{\s*color:\s*var\(--color-white\)/,visualType);
  }
  for(const [visualType,expected] of [
    ['outline','data-[state=checked]:text-[var(--df-accent)]'],
    ['soft','data-[state=checked]:text-[var(--df-accent)]'],
    ['neutral','data-[state=checked]:text-[var(--df-bg)]'],
    ['unstyled',null],
  ] as const){
    const tokens=classes(root(renderToStaticMarkup(<DefaultCheckbox defaultChecked visualType={visualType}/>)));
    assert.ok(!tokens.includes(paired),visualType+' non-accent-filled override unchanged');
    if(expected)assert.ok(tokens.includes(expected),visualType);
  }
  const invalid=classes(root(renderToStaticMarkup(<DefaultCheckbox defaultChecked invalid/>)));
  assert.ok(invalid.includes('data-[state=checked]:text-white')&&!invalid.includes(paired),'invalid red state remains independent');
});

test('Default marker sizing and explicit caller checked ink, important ink and inline color keep precedence',async()=>{
  for(const [size,markerSize] of [['sm','h-2.5'],['md','h-3'],['lg','h-3.5']] as const){
    const html=renderToStaticMarkup(<DefaultCheckbox defaultChecked="indeterminate" size={size}/>);
    assert.equal(markTags(html).length,2);
    for(const tag of markTags(html))assert.ok(classes(tag).includes(markerSize),size+' original mark dimension');
  }
  const ordinary=await renderLazy(<Checkbox version="default" defaultChecked className="data-[state=checked]:text-[#f0e1d2]"/>);
  let css=await cssFor(classes(root(ordinary)));
  const selected=Array.from(css.matchAll(/&\[data-state="checked"\]\s*\{\s*color:\s*([^;]+);/g),m=>m[1]);
  assert.deepEqual(selected,['var(--df-accent-foreground)','#f0e1d2'],'equal-specificity caller checked color must win');
  const important=await renderLazy(<Checkbox version="default" defaultChecked className="data-[state=checked]:text-[#abcdef]!"/>);
  css=await cssFor(classes(root(important)));
  assert.match(css,/&\[data-state="checked"\]\s*\{\s*color:\s*#abcdef\s*!important;/,'existing caller important declaration');
  const inline=await renderLazy(<Checkbox version="default" defaultChecked style={{color:'#334455'}}/>);
  assert.match(attrs(root(inline),'style')??'',/color:#334455/,'caller inline color preserved on real button');
});

test('physical Default mark oracle rejects invisible, transparent, low-contrast and drifting frames',()=>{
  const fill=[0,212,255,255],ink=[0,0,0,255],white=[255,255,255,255];
  const background=Array.from({length:4},()=>fill).flat();
  const actual=Array.from({length:4},(_,i)=>i<3?ink:fill).flat();
  assert.equal(assertDefaultMarkerPixels(actual,background,actual,2,2,'mark').count,3);
  assert.throws(()=>assertDefaultMarkerPixels(background,background,background,2,2,'invisible'));
  const low=Array.from({length:4},()=>white).flat();
  assert.throws(()=>assertDefaultMarkerPixels(low,background,low,2,2,'low contrast'));
  const transparent=actual.map((channel,index)=>index%4===3?0:channel);
  assert.throws(()=>assertDefaultMarkerPixels(transparent,background,transparent,2,2,'transparent'));
  assert.throws(()=>assertDefaultMarkerPixels(actual,background,background,2,2,'drift'));
  assert.throws(()=>assertDefaultMarkerPixels(actual,background.slice(4),actual,2,2,'geometry'));
});

test('forced mixed stroke crop covers transformed round cap plus quiet guard inside the flat native backing',()=>{
  const state={box:[16,441.59375,32,457.59375],viewport:[320,900],
    backing:{border:['1px','1px','1px','1px'],radius:['4px','4px','4px','4px']}};
  const mark={box:[18,443.59375,30,455.59375],strokeGeometry:{
    box:[20.5,449.59375,27.5,449.59375],matrix:[.5,0,0,.5],width:'2px',cap:'round',vectorEffect:'none'}};
  assert.deepEqual(forcedMixedStrokeClip(state,mark,'witness'),[19,448,10,4]);
  assert.throws(()=>forcedMixedStrokeClip(state,{...mark,strokeGeometry:{...mark.strokeGeometry,
    box:[20.5,445.59375,27.5,445.59375]}},'corner'),/flat host backing/);
  assert.throws(()=>forcedMixedStrokeClip(state,{...mark,strokeGeometry:{...mark.strokeGeometry,
    matrix:[0,0,0,0]}},'zero'),/finite painted stroke/);
  assert.throws(()=>forcedMixedStrokeClip(state,{...mark,strokeGeometry:{...mark.strokeGeometry,
    cap:'square'}},'unknown cap'),/round-cap/);
  assert.throws(()=>forcedMixedStrokeClip(state,{...mark,strokeGeometry:{...mark.strokeGeometry,
    width:'4px',vectorEffect:'non-scaling-stroke'}},'inflated'),/flat host backing/);
});

test('forced mixed guard rejects altered surrounding pixels and still requires exact restored stroke',()=>{
  const canvas=Array.from({length:20},()=>[255,255,255,255]).flat();
  const visible=canvas.slice();
  for(const i of [6,7,8])visible.splice(i*4,4,0,0,0,255);
  assert.equal(assertDefaultMarkerPixels(visible,canvas,visible,5,4,'guard').count,3);
  assert.doesNotThrow(()=>assertDefaultMarkerQuietGuard(visible,canvas,5,4,'guard'));
  const altered=canvas.slice();altered[0]=254;
  assert.throws(()=>assertDefaultMarkerQuietGuard(visible,altered,5,4,'edge'),/untouched one-pixel quiet guard/);
  const drift=visible.slice();drift[6*4]=1;
  assert.throws(()=>assertDefaultMarkerPixels(visible,canvas,drift,5,4,'restore'),/exact restored physical mark pixels/);
});
