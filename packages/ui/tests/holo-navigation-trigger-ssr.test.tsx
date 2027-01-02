import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuTrigger, NavigationMenuContent, NavigationMenuLink } from '../../../src/ui/components/holo-frame/navigation-menu';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import * as Public from '../../../src/ui/handlers/navigation-menu';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VersionContext } from '../../../src/ui/core/version-context';

const NativeTrigger=NavigationMenuTrigger as React.ComponentType<React.ComponentProps<typeof NavigationMenuTrigger> & {variant?:string;uiType?:string;visualType?:string}>;
const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const trigger=(html:string,id='native')=>{
  const candidates=[...html.matchAll(/<button\b[^>]*>/g)].map(x=>x[0]).filter(x=>attr(x,'id')===id);
  assert.equal(candidates.length,1,'one actual native Holo navigation trigger');return candidates[0];
};
const classes=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(row=>row[1].replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"').split(/\s+/)).filter(Boolean);
const css=async(html:string)=>(await compile('@theme { --spacing:.25rem; --text-sm:.875rem; --text-sm--line-height:1.25rem; --font-weight-medium:500; --tracking-wider:.05em; --font-sans: sans-serif; } @tailwind utilities;')).build([...new Set(classes(html))]);
const surface=(node:React.ReactNode,open=true)=>renderToStaticMarkup(<NavigationMenu defaultValue={open?'products':''}>
  <NavigationMenuList><NavigationMenuItem value="products">{node}<NavigationMenuContent>
    <NavigationMenuLink href="/products">All Products</NavigationMenuLink></NavigationMenuContent></NavigationMenuItem>
  </NavigationMenuList></NavigationMenu>);
const markup=(props:Record<string,unknown>={},open=true)=>surface(<NativeTrigger id="native" {...props}>Products</NativeTrigger>,open);
const rgb=(value:string)=>{
  if(/^#[0-9a-f]{6}$/i.test(value))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
  const m=/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);assert.ok(m,value);
  const h=Number(m[1]),s=Number(m[2])/100,l=Number(m[3])/100,a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))});
};
const lum=(a:number[])=>a.reduce((sum,n,i)=>{const v=n/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
const contrast=(a:number[],b:number[])=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};

test('Holo NavigationMenu native open stock trigger keeps fixed cyan and pairs visible ink across actual opaque variants',async()=>{
  const ratios:number[]=[];
  for(const variant of variants){
    const html=markup({variant}),button=trigger(html),compiled=await css(button);
    assert.deepEqual([attr(button,'type'),attr(button,'aria-expanded'),attr(button,'data-state')],[undefined,'true','open']);
    assert.ok(attr(button,'aria-controls'),'actual vendor linked content id');
    assert.match(compiled,/background-color: var\(--hf-border-main\);/);
    const paired=compiled.includes('color: #0a0e14;');
    assert.ok(paired||compiled.includes('color: var(--hf-bg);'),'actual emitted open ink role');
    const palette=createVariantCssVariables(variant,'holo-frame'),fill=rgb(palette['--hf-border-main']);
    const ratio=contrast(fill,paired?rgb('#0a0e14'):rgb(palette['--hf-bg']));
    ratios.push(ratio);
  }
  assert.ok(ratios.every(ratio=>ratio>=4.5),'actual authored Holo native open cyan/ink '+JSON.stringify(variants.map((variant,i)=>[variant,+ratios[i].toFixed(3)])));
  const stock=await css(trigger(markup({variant:'primary'})));
  assert.match(stock,/:where\(&\[data-state="?open"?\]\)\s*\{\s*color: #0a0e14;/);
  assert.match(stock,/:where\(&:focus\)\s*\{\s*color: #0a0e14;/);
  assert.match(stock,/:where\(&:hover\)\s*\{\s*color: #0a0e14;/);
  assert.ok(Math.min(...ratios)>=10,'known fixed Holo cyan paired dark ink margin');
  console.log('Holo native NavigationMenu open ink minimum '+Math.min(...ratios).toFixed(3)+':1');
});

test('Holo NavigationMenu stock native button has distinct 36px keyboard focus and preference-aware generated chevron',async()=>{
  const html=markup({},false),button=trigger(html),compiled=await css(html);
  assert.deepEqual([attr(button,'type'),attr(button,'aria-expanded'),attr(button,'data-state')],[undefined,'false','closed']);
  assert.match(compiled,/:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 9\);/);
  assert.match(compiled,/:where\(&\)\s*\{\s*border-radius: 0;/);
  assert.match(compiled,/:where\(&:focus-visible\)\s*\{[^{}]*outline-width: 2px;/);
  assert.match(compiled,/:where\(&:focus-visible\)\s*\{\s*outline-offset: 2px;/);
  assert.match(compiled,/outline-color: var\(--hf-border-main\);/);
  assert.match(compiled,/@media \(forced-colors: active\)[\s\S]*outline-color: Highlight;/);
  assert.match(compiled,/@media \(forced-colors: active\)[\s\S]*background-color: Highlight;/);
  assert.match(compiled,/@media \(forced-colors: active\)[\s\S]*color: HighlightText;/);
  const glyph=html.match(/<svg\b[^>]*data-holo-navigation-chevron=""[^>]*>/)?.[0];assert.ok(glyph,'single real owned native chevron');
  assert.equal(attr(glyph,'aria-hidden'),'true');assert.equal(attr(glyph,'focusable'),'false');
  const glyphCss=await css(glyph);
  assert.match(glyphCss,/transition-property: transform, translate, scale, rotate;/);
  assert.match(glyphCss,/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none;/);
  assert.match(glyphCss,/@media \(forced-colors: active\)[\s\S]*transition-property: none;/);
  const quiet=markup({effects:'off'}).match(/<svg\b[^>]*data-holo-navigation-chevron=""[^>]*>/)?.[0];assert.ok(quiet);
  assert.doesNotMatch(await css(quiet),/transition-property: transform/);
  const disabled=trigger(markup({disabled:true,type:'button'},false));assert.match(disabled,/disabled=""/);assert.equal(attr(disabled,'type'),'button','explicit native caller button type preserved');
});

test('Holo NavigationMenu direct native Slot retains one caller leaf and no generated child',()=>{
  const slot=surface(<NativeTrigger asChild id="native" className="caller-slot" style={{color:'#112233'}}><button type="button"><em>Caller</em></button></NativeTrigger>);
  assert.match(trigger(slot),/class="[^"]*caller-slot/);
  assert.match(trigger(slot),/style="color:#112233"/);assert.match(slot,/<em>Caller<\/em>/);
  assert.doesNotMatch(slot,/<svg\b/);
});
test('Holo NavigationMenu direct raw host retains caller content without generated child',()=>{
  const raw=surface(<NativeTrigger id="native" dangerouslySetInnerHTML={{__html:'<i>Raw native</i>'}} className="caller-raw"/>);
  assert.match(raw,/<i>Raw native<\/i>/);assert.doesNotMatch(raw,/<svg\b/);assert.match(trigger(raw),/caller-raw/);
});

test('Holo NavigationMenu stock caller class/inline and nonstock semantic/custom legacy stay distinct',async()=>{
  const html=markup({className:'h-12 bg-[#123456] text-[#abcdef] focus-visible:outline-4',style:{color:'#112233',backgroundColor:'#445566'}}),button=trigger(html);
  assert.match(button,/style="color:#112233;background-color:#445566"/);
  for(const candidate of ['h-12','bg-[#123456]','text-[#abcdef]','focus-visible:outline-4'])assert.ok(classes(button).includes(candidate));
  const compiled=await css(button);
  assert.match(compiled,/background-color: #123456;/);assert.match(compiled,/color: #abcdef;/);assert.match(compiled,/outline-width: 4px;/);
  for(const settings of [{variant:'warning-soft'},{variant:'operator-custom'},{visualType:'unstyled'},{uiType:'outline'}]){
    const legacy=markup(settings),c=classes(trigger(legacy));
    assert.ok(c.includes('data-[state=open]:text-[var(--hf-bg)]'),'exact prior nonstock open treatment');
    assert.ok(!c.some(x=>x.includes('#0a0e14')||x.includes('HighlightText')));
  }
});

test('Holo public lazy navigation routes real stock and caller Slot trigger through the native handler',async()=>{
  const node=<Public.NavigationMenu version="holo-frame" variant="primary" defaultValue="products">
    <Public.NavigationMenuList>
      <Public.NavigationMenuItem value="products">
        <Public.NavigationMenuTrigger id="native">Products</Public.NavigationMenuTrigger>
        <Public.NavigationMenuContent><Public.NavigationMenuLink href="/products">All Products</Public.NavigationMenuLink></Public.NavigationMenuContent>
      </Public.NavigationMenuItem>
      <Public.NavigationMenuItem value="caller">
        <Public.NavigationMenuTrigger asChild id="caller" className="caller-leaf"><button type="button"><em>Caller</em></button></Public.NavigationMenuTrigger>
      </Public.NavigationMenuItem>
    </Public.NavigationMenuList>
  </Public.NavigationMenu>;
  const html=await renderPipeableToString(node,renderToPipeableStream,15_000,'Holo public navigation SSR');
  assert.doesNotMatch(html,/Failed to load|arise-handler-loading/);
  const stock=trigger(html),leaf=trigger(html,'caller');
  assert.deepEqual([attr(stock,'type'),attr(stock,'aria-expanded'),attr(stock,'data-state')],[undefined,'true','open']);
  assert.match(await css(stock),/:where\(&\[data-state="?open"?\]\)\s*\{\s*color: #0a0e14;/);
  assert.match(leaf,/caller-leaf/);assert.match(leaf,/aria-expanded="false"/);assert.match(html,/<em>Caller<\/em>/);
  assert.equal([...html.matchAll(/data-holo-navigation-chevron=""/g)].length,1,'only owned native trigger generates chevron');
});


test('Holo public implicit visual default distinguishes real native button, submit and reset types without changing legacy aliases',async()=>{
  const renderTyped=(props:Record<string,unknown>,child:React.ReactNode='Products')=>renderPipeableToString(
    <VersionContext.Provider value={{version:'holo-frame',setVersion:()=>{}}}>
      <Public.NavigationMenu version="holo-frame" variant="primary" defaultValue="products">
        <Public.NavigationMenuList><Public.NavigationMenuItem value="products">
          <Public.NavigationMenuTrigger id="native" {...props}>{child}</Public.NavigationMenuTrigger>
          <Public.NavigationMenuContent><Public.NavigationMenuLink href="/products">All Products</Public.NavigationMenuLink></Public.NavigationMenuContent>
        </Public.NavigationMenuItem></Public.NavigationMenuList>
      </Public.NavigationMenu>
    </VersionContext.Provider>,renderToPipeableStream,15_000,'Holo typed public navigation SSR');
  const assertStock=async(html:string,type?:string)=>{
    const button=trigger(html);
    assert.deepEqual([attr(button,'type'),attr(button,'aria-expanded'),attr(button,'data-state')],[type,'true','open']);
    assert.match(await css(button),/:where\(&\[data-state="?open"?\]\)\s*\{\s*color: #0a0e14;/);
    assert.equal([...html.matchAll(/data-holo-navigation-chevron=""/g)].length,1);
    assert.doesNotMatch(html,/__ariseHoloNativeTypeDefault/i);
  };
  await assertStock(await renderTyped({}));
  for(const type of ['button','submit','reset'])await assertStock(await renderTyped({type}),type);
  await assertStock(await renderTyped({type:'button',uiType:'default'}),'button');
  await assertStock(await renderTyped({type:'submit',visualType:'default'}),'submit');
  await assertStock(await renderTyped({type:'button',version:undefined}),'button'); // actual global fallback
  const caller=await renderTyped({type:'button',className:'h-12 bg-[#123456] text-[#abcdef]',style:{color:'#112233'}});
  await assertStock(caller,'button');assert.match(trigger(caller),/h-12 bg-\[#123456\] text-\[#abcdef\]/);
  assert.match(trigger(caller),/style="color:#112233"/);
  for(const [props,child,generated] of [
    [{type:'submit',uiType:'outline'},'Products',true],
    [{type:'reset',visualType:'unstyled'},'Products',true],
    [{type:'button',uiType:'button'},'Products',true],
    [{type:'reset',visualType:'reset'},'Products',true],
    [{type:'button',variant:'warning-soft'},'Products',true],
    [{type:'button',variant:'operator-custom'},'Products',true],
    [{type:'button',asChild:true},<button type="button"><em>Caller</em></button>,false],
    [{type:'reset',dangerouslySetInnerHTML:{__html:'<i>Raw</i>'}},null,false],
  ] as const){
    const html=await renderTyped(props,child),button=trigger(html);
    assert.equal(attr(button,'type'),props.type);
    assert.ok(classes(button).includes('data-[state=open]:text-[var(--hf-bg)]'));
    assert.doesNotMatch(html,/data-holo-navigation-chevron|__ariseHoloNativeTypeDefault/i);
    assert.equal(/<svg\b/.test(html),generated);
  }
  const other=await renderTyped({type:'reset',version:'energy-shield'});
  assert.equal(attr(trigger(other),'type'),'reset');
  assert.doesNotMatch(other,/data-holo-navigation-chevron|__ariseHoloNativeTypeDefault/i);
});
