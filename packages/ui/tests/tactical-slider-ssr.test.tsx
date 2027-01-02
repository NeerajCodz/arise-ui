import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Slider as Native } from '../../../src/ui/components/tactical-hud/slider';
import { Slider as Public } from '../../../src/ui/handlers/slider';
import { SliderPrimitive } from '../../../src/ui/components/_base/slider';
import { getBracketsStyle } from '../../../src/ui/components/tactical-hud/_effects';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const weakRange=new Set(['default','primary','secondary','accent','neutral','inverse']);
const backings=[[10,14,20],[28,28,34],[25,49,59]];
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes=(tag:string)=>(attr(tag,'class')??'').replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const cssFor=async(tag:string)=>(await compile('@theme { --spacing:.25rem; --default-transition-duration:150ms; } @tailwind utilities;')).build([...new Set(classes(tag))]);
const compact=(s:string)=>s.trim().replace(/\s+/g,' ');
const stylePart=(tag:string,key:string)=>attr(tag,'style')?.split(';').find(p=>p.trim().startsWith(key+':'))?.trim().slice(key.length+1);
const direct=(props:Record<string,unknown>={})=>renderToStaticMarkup(<Native name="hud-range" defaultValue={[20,80]} {...props}/>);
const pub=(props:Record<string,unknown>={})=>renderPipeableToString(<VariantStyleProvider version="tactical-hud" variant={(props.variant??'default') as any}>
  <Public version="tactical-hud" name="hud-range" defaultValue={[20,80]} {...props}/></VariantStyleProvider>,
  renderToPipeableStream,15000,'Tactical HUD actual native Slider SSR');
function parts(html:string){
 const spans=[...html.matchAll(/<span\b[^>]*>/g)].map(m=>m[0]),track=spans.find(t=>classes(t).includes('overflow-hidden')&&classes(t).includes('h-2'));
 const range=spans.find(t=>classes(t).includes('absolute')&&classes(t).includes('h-full')&&t.includes('data-orientation'));
 const thumbs=spans.filter(t=>attr(t,'role')==='slider');
 assert.ok(track&&range,'actual native Radix track and range');assert.equal(thumbs.length,2,'actual native two thumb hosts');
 return {track,range,thumbs};
}
// Actual component-owned element props before vendor Collection resolves
// thumb values: Radix deliberately hides the native SSR thumb and forwards
// its original style after registration. Mounted CSSOM is verified separately.
function generatedParts(props:Record<string,unknown>={}){
 const root=(Native as unknown as {render:(props:Record<string,unknown>,ref:null)=>React.ReactElement<any>}).render({defaultValue:[20,80],...props},null);
 const children=React.Children.toArray(root.props.children) as React.ReactElement<any>[];
 const track=children[0],thumb=children[1].props.renderThumb(0) as React.ReactElement<any>;
 assert.equal(track.type,SliderPrimitive.Track);assert.equal(thumb.type,SliderPrimitive.Thumb);
 return {track:track.props,thumb:thumb.props};
}
const rgb=(value:string):number[]=>{
 if(/^#[0-9a-f]{6}$/i.test(value))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
 const m=/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);assert.ok(m,value);
 const h=Number(m[1]),s=Number(m[2])/100,l=Number(m[3])/100,a=s*Math.min(l,1-l);
 return [0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))));});
};
const resolve=(value:string,v:Record<string,string>)=>rgb(value.startsWith('var(')?v[value.slice(4,-1)]:value);
const lum=(color:number[])=>color.reduce((sum,byte,i)=>{const x=byte/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);
const contrast=(a:number[],b:number[])=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const over=(source:number[],back:number[],alpha:number)=>source.map((v,i)=>Math.round(v*alpha+back[i]*(1-alpha)));

test('Tactical actual native track uses the authored 2px/1px brackets rather than overlapping fixed 15px layers',async()=>{
 const expected=getBracketsStyle('2px','1px','4px');
 for(const render of [direct,pub])for(const orientation of ['horizontal','vertical']){
  const {track}=parts(await render({orientation,variant:'primary',effects:'off'}));
  assert.equal(compact(stylePart(track,'background-size')??''),compact(expected.backgroundSize),'actual emitted native track bracket dimensions');
  assert.equal(compact(stylePart(track,'background-image')??''),compact(expected.backgroundImage),'actual emitted 1px bracket and retained 4px pips');
  assert.equal(compact(stylePart(track,'background-position')??''),compact(expected.backgroundPosition));
  assert.match(await cssFor(track),/height: calc\(var\(--spacing\) \* 2\);/);
 }
});
test('Tactical actual generated native thumb owns its intended 4px/2px brackets and zero-size pips',()=>{
 const expected=getBracketsStyle('4px','2px','0px');
 for(const orientation of ['horizontal','vertical']){
  const {thumb}=generatedParts({orientation,variant:'default',effects:'on'});
  assert.equal(compact(thumb.style.backgroundSize),compact(expected.backgroundSize));
  assert.equal(compact(thumb.style.backgroundImage),compact(expected.backgroundImage));
  assert.equal(compact(thumb.style.backgroundPosition),compact(expected.backgroundPosition));
  assert.ok(thumb.className.includes('h-5 w-5'),'actual original 20px native Thumb');
 }
});
test('Tactical actual stock palette range, track markers, thumb brackets and independent focus contrast stay qualified',async()=>{
 const measurements=[];
 for(const variant of variants){
  const html=direct({variant,effects:'off'}),publicHtml=await pub({variant,effects:'off'}),a=parts(html),b=parts(publicHtml);
  assert.equal(attr(a.range,'class'),attr(b.range,'class'),'actual direct/public native range role');
  const trackCss=await cssFor(a.track),rangeCss=await cssFor(a.range),thumbCss=await cssFor(a.thumbs[0]),v=createVariantCssVariables(variant,'tactical-hud'),actual=generatedParts({variant,effects:'off'});
  assert.match(trackCss,/color-mix\(in oklab, var\(--th-bg\) 50%, transparent\)/,'authored 50% quiet face');
  const rangeRole=rangeCss.includes('background-color: var(--th-text);')?'--th-text':'--th-primary';
  const trackBracket=resolve(actual.track.style['--th-bracket']??v['--th-bracket'],v),trackPip=resolve(actual.track.style['--th-pip']??v['--th-pip'],v);
  const thumbBracket=resolve(actual.thumb.style['--th-bracket']??v['--th-bracket'],v);
  const focusRole=thumbCss.includes('outline-color: var(--df-ring);')?'--df-ring':'--th-primary';
  const quiet=backings.map(b=>over(rgb(v['--th-bg']),b,.5));
  const ratios=[...quiet.map(b=>contrast(rgb(v[rangeRole]),b)),...quiet.map(b=>contrast(trackBracket,b)),...quiet.map(b=>contrast(trackPip,b)),
    contrast(thumbBracket,rgb(v['--th-surface'])),...backings.map(b=>contrast(rgb(v[focusRole]),b))];
  measurements.push([variant,rangeRole,+Math.min(...ratios).toFixed(3)]);
  assert.equal(rangeRole,weakRange.has(variant)?'--th-text':'--th-primary','only actual weak opaque range palettes borrow the existing readable role');
  assert.ok(ratios.every(r=>r>=3),variant+' actual selected role contrast '+JSON.stringify(ratios));
  assert.match(thumbCss,/outline-width: 2px;/);assert.match(thumbCss,/outline-offset: 2px;/);
 }
 console.log('Tactical HUD Slider actual contrast '+JSON.stringify(measurements));
});
test('Tactical secondary caller Slot/raw preserve a caller-owned host, native children and content without generated replacement',async()=>{
 for(const render of [direct,pub]){
  const slot=await render({asChild:true,children:<span id="hud-caller" style={{color:'rebeccapurple'}} className="caller"><SliderPrimitive.Track className="caller-track"><SliderPrimitive.Range/></SliderPrimitive.Track><SliderPrimitive.Thumb aria-label="Caller thumb"/></span>,defaultValue:[50]});
  assert.match(slot,/id="hud-caller"/);assert.match(slot,/color:rebeccapurple/);assert.match(slot,/caller-track/);assert.match(slot,/aria-label="Caller thumb"/);
  assert.equal([...slot.matchAll(/role="slider"/g)].length,1,'only caller-owned real native thumb');assert.doesNotMatch(slot,/--corner:|background-image:[^"]*--th-bracket|bg-\[var\(--th-primary\)\]/);
  const raw=await render({dangerouslySetInnerHTML:{__html:'<i>HUD raw owner</i>'}});assert.match(raw,/<i>HUD raw owner<\/i>/);assert.doesNotMatch(raw,/role="slider"|--corner:/);
 }
});
test('Tactical actual direct/public range geometry and native orientation/form proxy contracts persist',async()=>{
 for(const render of [direct,pub])for(const orientation of ['horizontal','vertical']){
  const html=await render({orientation,variant:'primary'}),{range,thumbs}=parts(html);
  assert.equal(attr(range,'style'),orientation==='vertical'?'bottom:20%;top:20%':'left:20%;right:20%');
  for(const thumb of thumbs){assert.equal(attr(thumb,'role'),'slider');assert.equal(attr(thumb,'aria-orientation'),orientation);assert.equal(attr(thumb,'aria-valuemin'),'0');assert.equal(attr(thumb,'aria-valuemax'),'100');assert.equal(attr(thumb,'tabindex'),'0');}
  const inputs=[...html.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]);assert.equal(inputs.length,2);
  assert.ok(inputs.every(i=>attr(i,'name')==='hud-range[]'),'actual two same-name native form proxies');
 }
});
test('Tactical native forced roles and reduced motion remain scoped to actual generated track/range/thumb',async()=>{
 const {track,range,thumbs}=parts(await pub({variant:'primary',effects:'on'}));
 const trackCss=await cssFor(track),rangeCss=await cssFor(range),thumbCss=await cssFor(thumbs[0]);
 assert.match(trackCss,/@media \(forced-colors: active\)[\s\S]*background-color: ButtonFace;/);
 assert.match(trackCss,/@media \(forced-colors: active\)[\s\S]*outline-color: ButtonText;/);
 assert.match(rangeCss,/@media \(forced-colors: active\)[\s\S]*background-color: Highlight;/);
 assert.match(rangeCss,/@media \(forced-colors: active\)[\s\S]*forced-color-adjust: none;/);
 assert.match(thumbCss,/@media \(forced-colors: active\)[\s\S]*background-color: ButtonFace;/);
 assert.match(thumbCss,/@media \(forced-colors: active\)[\s\S]*border-color: ButtonText;/);
 assert.match(thumbCss,/@media \(forced-colors: active\)[\s\S]*outline-color: Highlight;/);
 assert.match(thumbCss,/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none;/);
});

test('Tactical explicit visual, translucent and custom-effect paths preserve original bracket geometry, native range and caller-owned root styling',async()=>{
 const legacy=getBracketsStyle();
 for(const props of [
   {type:'soft'},{uiType:'outline'},{visualType:'custom'},{type:'soft',uiType:'solid',visualType:'outline'},
   {variant:'danger-soft'},{variant:'success-soft'},{variant:'warning-soft'},{variant:'operator-custom'},{effects:'custom'},
 ]){
  const settings={...props,id:'hud-explicit-root',className:'caller-root w-64',style:{color:'rebeccapurple',fontWeight:700}};
  const generated=generatedParts(settings);
  assert.equal(compact(generated.thumb.style.backgroundSize),compact(legacy.backgroundSize));
  assert.ok(generated.thumb.className.includes('focus-visible:ring-2'));
  for(const render of [direct,pub]){
   const html=await render(settings),{track,range,thumbs}=parts(html);
   assert.equal(compact(stylePart(track,'background-size')??''),compact(legacy.backgroundSize));
   assert.ok(classes(range).includes('bg-[var(--th-primary)]'));
   assert.ok(thumbs.every(thumb=>classes(thumb).includes('focus-visible:ring-2')));
   const root=[...html.matchAll(/<span\b[^>]*>/g)].map(m=>m[0]).find(tag=>attr(tag,'id')==='hud-explicit-root');
   assert.ok(root&&classes(root).includes('caller-root')&&classes(root).includes('w-64'));
   assert.equal(stylePart(root,'color'),'rebeccapurple');assert.equal(stylePart(root,'font-weight'),'700');
  }
 }
 for(const render of [direct,pub]){
  const html=await render({id:'hud-stock-root',className:'caller-root w-64',style:{color:'rebeccapurple',fontWeight:700}});
  const root=[...html.matchAll(/<span\b[^>]*>/g)].map(m=>m[0]).find(tag=>attr(tag,'id')==='hud-stock-root');
  assert.ok(root&&classes(root).includes('caller-root')&&classes(root).includes('w-64'));
  assert.equal(stylePart(root,'color'),'rebeccapurple');assert.equal(stylePart(root,'font-weight'),'700');
 }
});

test('Tactical explicit stock caller HUD paint tokens retain the full original native leaf paint rather than shadowing the caller roles',async()=>{
 const legacy=getBracketsStyle(),violations:string[]=[];
 const verify=(condition:boolean,label:string)=>{if(!condition)violations.push(label);};
 for(const own of [
   {style:{'--th-bracket':'#ef4444'}},
   {style:{'--th-pip':'#38bdf8'}},
   {style:{'--th-primary':'#22c55e'}},
   {style:{'--th-text':'#facc15'}},
   {style:{'--th-bg':'#123456'}},
   {style:{'--th-surface':'#654321'}},
   {style:{'--df-accent-foreground':'#a855f7'}},
   {style:{'--df-ring':'#f472b6'}},
   {className:'[--th-bracket:#ef4444]'},
   {className:'[--th-pip:#38bdf8]!'},
   {className:'[&_[role=slider]]:[--th-bracket:#ef4444]'},
   {className:'[&>span]:[--th-bracket:#ef4444]'},
   {className:'[&_*]:[--th-pip:#38bdf8]'},
   {className:'hover:[--th-primary:#22c55e]'},
   {className:'[&:hover]:[--th-bracket:#ef4444]'},
   {className:'[&:is(.a,.b)]:[--th-bracket:#ef4444]'},
 ]){
  const settings={variant:'inverse',id:'hud-token-root',...own},label=JSON.stringify(own);
  if(own.className){
   const compiled=(await compile('@tailwind utilities;')).build([own.className]);
   assert.match(compiled,/--th-(?:bracket|primary|pip): #[0-9a-f]{6}/);
   const targets:Record<string,RegExp>={
    '[&_[role=slider]]:[--th-bracket:#ef4444]':/& \[role=slider\]/,
    '[&>span]:[--th-bracket:#ef4444]':/&>span/,
    '[&_*]:[--th-pip:#38bdf8]':/& \*/,
    'hover:[--th-primary:#22c55e]':/&:hover/,
    '[&:hover]:[--th-bracket:#ef4444]':/&:hover/,
    '[&:is(.a,.b)]:[--th-bracket:#ef4444]':/&:is\(\.a,\.b\)/,
   };
   if(targets[own.className])assert.match(compiled,targets[own.className],'real authored Tailwind owner selector');
   else assert.doesNotMatch(compiled,/&(?:::| | >|>)/,'direct host property');
  }
  const generated=generatedParts(settings);
  verify(generated.track.style['--th-bracket']===undefined,label+' generated Track shadows native caller bracket');
  verify(generated.track.style['--th-pip']===undefined,label+' generated Track shadows native caller pip');
  verify(generated.thumb.style['--th-bracket']===undefined,label+' generated Thumb shadows native caller bracket');
  verify(compact(generated.track.style.backgroundSize)===compact(legacy.backgroundSize),label+' generated Track not legacy geometry');
  verify(compact(generated.thumb.style.backgroundSize)===compact(legacy.backgroundSize),label+' generated Thumb not legacy geometry');
  for(const [mode,render] of [['direct',direct],['public',pub]] as const){
   const html=await render(settings),{track,range,thumbs}=parts(html);
   verify(classes(range).includes('bg-[var(--th-primary)]'),mode+' '+label+' native Range no longer consumes caller cascading role');
   verify(compact(stylePart(track,'background-size')??'')===compact(legacy.backgroundSize),mode+' '+label+' native Track not legacy geometry');
   verify(stylePart(track,'--th-bracket')===undefined&&stylePart(track,'--th-pip')===undefined,mode+' '+label+' native Track shadows caller roles');
   verify(thumbs.every(thumb=>classes(thumb).includes('focus-visible:ring-2')),mode+' '+label+' native Thumb not legacy focus');
   const root=[...html.matchAll(/<span\b[^>]*>/g)].map(m=>m[0]).find(tag=>attr(tag,'id')==='hud-token-root');
   assert.ok(root);
   if(own.className)assert.ok(classes(root).includes(own.className),'explicit caller native class remains '+own.className+' actual '+attr(root,'class'));
   if(own.style)for(const [key,value] of Object.entries(own.style))assert.equal(stylePart(root,key),value,'explicit caller native token remains');
  }
 }
 assert.deepEqual(violations,[],'actual direct/public caller-owned native paint must not be rewritten');
});

test('Tactical actual compiled pseudo-only and hidden-input-only token utilities do not disable unrelated native Track and Thumb repair',async()=>{
 const stock=getBracketsStyle('2px','1px','4px');
 for(const [className,selector] of [
   ['before:[--th-bracket:#ef4444]',/&::before/],
   ['after:[--th-pip:#38bdf8]',/&::after/],
   ['[&_input]:[--th-pip:#38bdf8]',/& input/],
   ['[&>input]:[--th-primary:#22c55e]',/&>input/],
 ] as const){
  const css=(await compile('@tailwind utilities;')).build([className]);
  assert.match(css,selector,'actual compiler selector cannot own a painted native span');
  const settings={variant:'inverse',id:'hud-unrelated-token-root',className};
  const generated=generatedParts(settings);
  assert.equal(compact(generated.track.style.backgroundSize),compact(stock.backgroundSize));
  assert.equal(generated.track.style['--th-bracket'],'var(--th-text)');
  for(const render of [direct,pub]){
   const html=await render(settings),{track,range}=parts(html);
   assert.equal(compact(stylePart(track,'background-size')??''),compact(stock.backgroundSize));
   assert.ok(classes(range).includes('bg-[var(--th-text)]'));
   const root=[...html.matchAll(/<span\b[^>]*>/g)].map(m=>m[0]).find(tag=>attr(tag,'id')==='hud-unrelated-token-root');
   assert.ok(root&&classes(root).includes(className),'caller utility remains unchanged '+className+' actual '+attr(root,'class'));
  }
 }
});
