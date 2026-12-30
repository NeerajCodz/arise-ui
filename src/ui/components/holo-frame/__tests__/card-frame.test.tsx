import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { Card } from '../card';

const contour=/\barise-holo-card-frame\b/;
const ring='class="arise-holo-card-frame__ring"';
const child=<button type="button" data-panel-child="yes">Projected content</button>;
const standardChild='<button type="button" data-panel-child="yes">Projected content</button>';

function assertStandard(html:string,type:string) {
  assert.match(html,contour);
  assert.equal(html.split(ring).length,2,html);
  assert.match(html,/aria-hidden="true" class="arise-holo-card-frame__ring"/);
  assert.ok(html.includes(standardChild),html);
  assert.ok(html.indexOf(standardChild)<html.indexOf(ring),html);
  assert.match(html,new RegExp('data-type="'+type+'"'));
  assert.match(html,/\bborder border-\[var\(--hf-border-(?:main|dim)\)\]/);
  assert.doesNotMatch(html,/transform:skew|skewX\(|aria-hidden="true"[^>]*>Projected content/);
  if(type==='default') assert.match(html,/bg-\[rgba\(12,16,28,0\.55\)\].*text-\[var\(--hf-text\)\] shadow-lg/);
  if(type==='solid') assert.match(html,/bg-\[var\(--hf-surface\)\].*text-\[var\(--hf-text\)\] shadow-md/);
  if(type==='outline') assert.match(html,/bg-transparent.*text-\[var\(--hf-border-main\)\]/);
}
function assertFallback(html:string) {
  assert.doesNotMatch(html,contour);
  assert.doesNotMatch(html,/arise-holo-card-frame__ring/);
  assert.match(html,/\bborder border-\[var\(--hf-border-(?:main|dim)\)\]/);
}

test('native Holo Frame Card renders one physical contour after original content while effects toggle retains structure', () => {
  for(const type of ['default','solid','outline'] as const) {
    for(const effects of ['on','off'] as const) for(const size of ['sm','md','lg'] as const) {
      const html=renderToStaticMarkup(<Card type={type} size={size} effects={effects} className="w-full max-w-64 min-w-0">{child}</Card>);
      assertStandard(html,type);
      assert.match(html,new RegExp('data-size="'+size+'"'));
      assert.match(html,new RegExp(size==='sm'?'p-4 text-sm rounded-lg':size==='md'?'p-6 text-base rounded-xl':'p-8 text-lg rounded-2xl'));
    }
  }
  const interactive=renderToStaticMarkup(<Card clickable effects="on">{child}</Card>);
  assertStandard(interactive,'default');
  assert.match(interactive,/role="button" tabindex="0"/);
  assert.match(interactive,/motion-reduce:transition-none/);
  assert.match(interactive,/motion-reduce:active:scale-100/);
  for(const type of ['ghost','flat','link','unstyled','contrast'] as const) {
    const html=renderToStaticMarkup(<Card type={type}>{child}</Card>);
    assert.doesNotMatch(html,contour);
    assert.ok(html.includes(standardChild),html);
  }
});

test('Holo Frame Card opts out for native Slot, caller-owned clip, border, shadow, padding and raw HTML while forwarding original styles', () => {
  const slot=renderToStaticMarkup(<Card asChild className="w-full"><section data-caller-shell="yes">{child}</section></Card>);
  assertFallback(slot);assert.match(slot,/^<section\b/);assert.match(slot,/data-caller-shell="yes"/);assert.ok(slot.endsWith(standardChild+'</section>'));
  const replaced=renderToStaticMarkup(<Card asChild><img alt="Holo art" /></Card>);
  assertFallback(replaced);assert.match(replaced,/^<img\b[^>]*alt="Holo art"/);
  const styles=[
    {clipPath:'none'},{borderWidth:4},{padding:0},{paddingInline:4},{boxShadow:'0 1px 2px black'},
    {outline:'2px solid red'},{position:'static' as const},{display:'contents' as const},
  ];
  for(const style of styles) {
    const html=renderToStaticMarkup(<Card style={style}>{child}</Card>);
    assertFallback(html);assert.ok(html.includes(standardChild),html);assert.match(html,/style="/);
    assert.match(html,/shadow-lg/);
  }
  for(const className of ['border-0','sm:border-4','rounded-lg','px-1','sm:p-0','p-0!','[padding:0]',
    '[clip-path:none]','clip-path-none','shadow-none','shadow-[0_1px_2px_black]','caller-geometry',
    'overflow-visible','static','contents','outline-2','ring-2','h-12']) {
    const html=renderToStaticMarkup(<Card className={className}>{child}</Card>);
    assertFallback(html);assert.ok(html.includes(standardChild),html);
    assert.ok(html.match(/class="([^"]*)"/)?.[1].endsWith(className),html);
  }
  const raw=renderToStaticMarkup(<Card dangerouslySetInnerHTML={{__html:'<p>Caller raw content</p>'}}/>);
  assertFallback(raw);assert.match(raw,/<p>Caller raw content<\/p>/);
});

test('ordinary Holo Frame Card retains caller background utility and exact inline background longhands without changing original content', () => {
  const classes='w-full bg-[linear-gradient(red,blue)] text-sm';
  const html=renderToStaticMarkup(<Card className={classes} style={{backgroundImage:'linear-gradient(red,blue)',
    backgroundSize:'17px 19px',backgroundPosition:'2px 3px',backgroundRepeat:'repeat-x'}}>{child}</Card>);
  assertStandard(html,'default');
  assert.ok(html.match(/class="([^"]*)"/)?.[1].endsWith(classes),html);
  assert.match(html,/style="background-image:linear-gradient\(red,blue\);background-size:17px 19px;background-position:2px 3px;background-repeat:repeat-x"/);
});

test('actual public Holo Frame dispatcher retains the physical contour on and off and native caller shape opt-outs', {timeout:30_000}, async () => {
  for(const type of ['default','solid','outline'] as const) for(const effects of ['on','off'] as const) {
    const html=await renderPipeableToString(<PublicCard version="holo-frame" type={type} effects={effects}>{child}</PublicCard>,renderToPipeableStream);
    assertStandard(html,type);assert.doesNotMatch(html,/Failed to load card/);
  }
  const custom=await renderPipeableToString(<PublicCard version="holo-frame" style={{clipPath:'none',borderWidth:4}}>{child}</PublicCard>,renderToPipeableStream);
  assertFallback(custom);assert.match(custom,/clip-path:none;border-width:4px/);
  const slot=await renderPipeableToString(<PublicCard version="holo-frame" {...{asChild:true}}><section data-caller-shell="yes">{child}</section></PublicCard>,renderToPipeableStream);
  assertFallback(slot);assert.match(slot,/<section\b[^>]*data-caller-shell="yes"/);assert.ok(slot.includes(standardChild+'</section>'),slot);
});

test('locked Tailwind compiler retains opt-in Holo geometry, exact normal inset, hidden native fallback and forced-color focus', async () => {
  const file=new URL('../card-frame.css',import.meta.url);assert.ok(existsSync(file),'family contour CSS missing');
  const css=readFileSync(file,'utf8');
  const index=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8');
  assert.equal(index.split('@import "./ui/components/holo-frame/card-frame.css";').length,2);
  const compiled=(await compile(css+'\n@tailwind utilities;')).build([]);
  const normalized=compiled.replace(/\s+/g,' ');
  assert.match(normalized,/\.arise-holo-card-frame__ring\s*\{\s*display:\s*none;/);
  assert.match(normalized,/@supports.*polygon\(evenodd/);
  assert.match(normalized,/container-type:\s*size/);
  assert.match(normalized,/--arise-holo-skew:\s*min\(16px,\s*25%\)/);
  assert.match(normalized,/clip-path:\s*polygon\(var\(--arise-holo-skew\) 0,\s*100% 0,\s*calc\(100% - var\(--arise-holo-skew\)\) 100%,\s*0 100%\)/);
  assert.match(normalized,/--_holo-skew:\s*min\(16px,\s*25cqw\)/);
  assert.match(normalized,/--_holo-angle:\s*atan2\(max\(1px,\s*100cqh\),\s*var\(--_holo-skew\)\)/);
  assert.match(normalized,/--_holo-near:\s*calc\(var\(--_holo-line\) \* tan\(calc\(var\(--_holo-angle\) \/ 2\)\)\)/);
  assert.match(normalized,/--_holo-far:\s*calc\(var\(--_holo-line\) \/ tan\(calc\(var\(--_holo-angle\) \/ 2\)\)\)/);
  assert.match(normalized,/clip-path:\s*polygon\(evenodd,\s*var\(--_holo-outer\),\s*var\(--_holo-inner\)\)/);
  assert.match(normalized,/--_holo-line:\s*min\(1px,\s*5cqw,\s*20cqh\)/);
  assert.match(normalized,/--_holo-line:\s*min\(3px,\s*5cqw,\s*20cqh\)/);
  assert.match(normalized,/pointer-events:\s*none/);
  assert.match(normalized,/@media \(forced-colors:\s*active\)/);
  assert.match(normalized,/background-color:\s*CanvasText/);
  assert.match(normalized,/background-color:\s*Highlight/);
  assert.match(normalized,/forced-color-adjust:\s*none/);
  assert.doesNotMatch(normalized,/transform:\s*skew|animation:/);
});

type Point=[number,number];
const distance=(p:Point,a:Point,b:Point)=>Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/Math.hypot(b[0]-a[0],b[1]-a[1]);

test('Holo slant half-angle math maintains equal physical normal width and a positive inner opening at narrow and wide sizes', () => {
  for(const [width,height] of [[480,160],[256,140],[190,120],[64,33],[20,15],[8,4],[80,1]]) {
    const skew=Math.min(16,width*.25);
    const outer:Point[]=[[skew,0],[width,0],[width-skew,height],[0,height]];
    for(const nominal of [1,3]) {
      const line=Math.min(nominal,width*.05,height*.2);
      const half=Math.atan2(height,skew)/2,near=line*Math.tan(half),far=line/Math.tan(half);
      const inner:Point[]=[[skew+near,line],[width-far,line],[width-skew-near,height-line],[far,height-line]];
      for(let i=0;i<4;i++) {
        const p=inner[i],prev=(i+3)%4,next=(i+1)%4;
        assert.ok(Math.abs(distance(p,outer[prev],outer[i])-line)<1e-8);
        assert.ok(Math.abs(distance(p,outer[i],outer[next])-line)<1e-8);
      }
      assert.ok(inner[0][0]<inner[1][0]&&inner[3][0]<inner[2][0]&&inner[0][1]<inner[3][1]);
    }
  }
});

test('physical Holo contour does not substitute fill/ink tokens; known opaque provider default remains readable', () => {
  const t=createVariantCssVariables('default','holo-frame');
  const rgb=(value:string)=>[1,3,5].map(i=>parseInt(value.substring(i,i+2),16)/255);
  const lum=(color:number[])=>color.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  const l=[lum(rgb(t['--hf-surface'])),lum(rgb(t['--hf-text']))];
  assert.ok((Math.max(...l)+.05)/(Math.min(...l)+.05)>=4.5);
  const html=renderToStaticMarkup(<Card type="solid">{child}</Card>);
  assertStandard(html,'solid');
});

test('actual Holo gallery witness derives all slanted edges, joins and normal thickness independently of CSS, and rejects missing or unrestored paint', async () => {
  const { holoPerimeterSamples, assertHoloNaturalPixels }=await import('../../../../../scripts/holo-frame-card-browser.mjs');
  const {skew,probes}=holoPerimeterSamples([20,30,276,170],1);
  assert.equal(skew,16);
  assert.equal(probes.filter(p=>p.kind==='join').length,4);
  assert.ok(probes.filter(p=>p.kind==='edge'&&p.edge===1).length>=140);
  assert.ok(probes.filter(p=>p.kind==='edge'&&p.edge===3).length>=140);
  assert.equal(probes.filter(p=>p.kind==='thickness').length,4);
  assert.equal(holoPerimeterSamples([0,0,40,35],1).skew,10);
  // For the pure oracle, provide known independent natural peer colors.
  const ink=[0,220,255,255],quiet=[10,20,30];
  const samples=probes.map(p=>p.points.map(()=>quiet.slice()));
  const visible=probes.map((p,i)=>p.points.map((_,j)=>
    p.kind==='clear'?quiet.slice():p.kind==='thickness'&&j!==Math.floor(p.points.length/2)?quiet.slice():ink.slice(0,3)));
  assert.doesNotThrow(()=>assertHoloNaturalPixels(probes,visible,samples,structuredClone(visible),ink));
  const broken=structuredClone(visible);
  const slant=probes.findIndex(p=>p.kind==='edge'&&p.edge===1);
  broken[slant]=probes[slant].points.map(()=>quiet.slice());
  assert.throws(()=>assertHoloNaturalPixels(probes,broken,samples,structuredClone(broken),ink),/gap/);
  const restored=structuredClone(visible);restored[slant][0][1]-=1;
  assert.throws(()=>assertHoloNaturalPixels(probes,visible,samples,restored,ink),/restored.*pixels/);
});

test('ordinary Holo Card keeps the same React caller-child tree across both contour eligibility transitions',()=>{
  // This structural React element check pins the reconciliation boundary.
  // The packed/wrapper Chromium canary independently mounts and edits two
  // keyed stateful caller children to verify the observable runtime behavior.
  const keyed=[<input key="input" defaultValue="caller"/>,<button key="button">Caller action</button>];
  type ChildProps={children?:React.ReactNode};
  const render=(Card as unknown as {render(props:React.ComponentProps<typeof Card>,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<ChildProps>}).render;
  const shaped=render({children:keyed},null);
  const native=render({children:keyed,style:{padding:8}},null);
  const again=render({children:keyed},null);
  assert.equal(shaped.type,native.type);
  for(const element of [shaped,native,again]){
    const body=element.props.children;
    assert.ok(React.isValidElement<ChildProps>(body),'ordinary body must retain its stable React Fragment boundary');
    assert.equal(body.type,React.Fragment);
    assert.ok(Array.isArray(body.props.children));
    assert.equal(body.props.children[0],keyed,'original caller array must occupy the same first fragment position');
  }
  const slotChild=<section key="slot">{keyed}</section>;
  const slot=render({asChild:true,children:slotChild},null);
  assert.equal(slot.props.children,slotChild,'Slot must receive its single original child directly');
  const raw=render({dangerouslySetInnerHTML:{__html:'<p>Caller markup</p>'}},null);
  assert.equal(raw.props.children,undefined,'raw HTML host must not receive a Fragment child');
});

test('Holo physical focus oracle accepts measured translucent native system ink without treating it as opaque or invisible',async()=>{
  const {holoPerimeterSamples,assertHoloNaturalPixels,assertHoloSystemPaint}=await import('../../../../../scripts/holo-frame-card-browser.mjs');
  const {probes}=holoPerimeterSamples([20,30,276,170],3);
  const ink=[5,0,72,204],quiet=[255,255,255];
  const composite=ink.slice(0,3).map((v,i)=>Math.round(v*ink[3]/255+(1-ink[3]/255)*quiet[i]));
  const peer=probes.map(p=>p.points.map(()=>quiet.slice()));
  const visible=probes.map(p=>p.points.map((_,j)=>
    p.kind==='clear'||(p.kind==='thickness'&&Math.abs(j-Math.floor(p.points.length/2))>1)?quiet.slice():composite.slice()));
  assert.doesNotThrow(()=>assertHoloNaturalPixels(probes,visible,peer,structuredClone(visible),ink));
  assert.throws(()=>assertHoloNaturalPixels(probes,visible,peer,structuredClone(visible),[5,0,72,255]),/wrong true-normal thickness/);
  assert.throws(()=>assertHoloNaturalPixels(probes,visible,peer,structuredClone(visible),[5,0,72,0]),/alpha/);
  const system={color:'rgba(5, 0, 72, 0.8)',rgba:ink};
  assert.doesNotThrow(()=>assertHoloSystemPaint(system,structuredClone(system)));
  assert.throws(()=>assertHoloSystemPaint({...system,rgba:[5,0,72,128]},system),/system-color RGBA/);
  assert.throws(()=>assertHoloSystemPaint({color:'transparent',rgba:[0,0,0,0]},{color:'transparent',rgba:[0,0,0,0]}),/alpha/);
});

test('historical Holo outline extent receipt fails closed when unmeasured, modern exact geometry only permits A-local projection',async()=>{
  const {localVisibleBottomReceipt}=await import('../../../../../scripts/viewport-paint-receipt.mjs');
  const {assertHoloCaptureState,assertHoloPeerState}=await import('../../../../../scripts/holo-frame-card-browser.mjs');
  const {receipt:raw}=JSON.parse(readFileSync(new URL('./fixtures/holo-outline-extent-receipt.json',import.meta.url),'utf8'));
  assert.deepEqual(raw.before.box,[80,412,336,600]);assert.deepEqual(raw.after.box,raw.before.box);
  assert.deepEqual(raw.before.ringBox,raw.after.ringBox);
  assert.deepEqual(raw.before.viewport,[1440,900]);assert.deepEqual(raw.before.scroll,[0,1093,1425,2819]);
  assert.deepEqual(raw.after.scroll,[0,1093,1425,2817]);
  const firstChanged=raw.before.ancestors.findIndex((entry:typeof raw.before.ancestors[number],i:number)=>entry.box[3]!==raw.after.ancestors[i].box[3]);
  assert.equal(firstChanged,7);assert.equal(raw.before.ancestors[firstChanged].box[3],1646);assert.equal(raw.after.ancestors[firstChanged].box[3],1644);
  // This was the genuine historical Holo receipt, not a complete modern
  // measurement: absent node IDs, clip/motion/containment guards must never
  // be guessed or sent through the legacy Neon context shape.
  assert.equal(raw.before.ancestors[firstChanged].nodeId,undefined);
  assert.equal(raw.before.ancestors[firstChanged].clipPath,undefined);
  assert.equal(localVisibleBottomReceipt(raw.before,raw.after,'flat-scroll'),raw.after);
  assert.throws(()=>assertHoloCaptureState('A',raw.before,raw.after),/geometry\/paint\/ancestor state moved/);

  // Controlled synthetic modern receipt. Only the actual historical geometry
  // and observed fields above are reused; the fully inactive guard values,
  // stable node identities and modern focus fields here are test inputs,
  // not a claim that old Chromium measured them.
  const modern=(frame:typeof raw.before)=>{
    const f=structuredClone(frame);
    f.ancestors=f.ancestors.map((entry:typeof raw.before.ancestors[number],i:number)=>({
      ...entry,nodeId:i+1,overflowX:entry.overflow,overflowY:entry.overflow,
      clipPath:'none',maskImage:'none',backdropFilter:'none',perspective:'none',contain:'none',clip:'auto',position:'relative',
      translate:'none',rotate:'none',scale:'none',offsetPath:'none',contentVisibility:'visible',
    }));
    f.host.nodeId=100;f.ring.nodeId=101;
    f.content=f.content.map((entry:typeof raw.before.content[number],i:number)=>({...entry,nodeId:102+i}));
    f.focus={active:120,visible:false,within:false};
    return f;
  };
  const a=modern(raw.before),after=modern(raw.after),b=structuredClone(after);
  b.ring.visibility='hidden';
  const originalA=structuredClone(a),originalAfter=structuredClone(after);
  assert.doesNotThrow(()=>assertHoloCaptureState('A',a,after));
  assert.doesNotThrow(()=>assertHoloPeerState(a,b,after));
  assert.deepEqual(a,originalA);assert.deepEqual(after,originalAfter);
  for(const kind of ['B','A-prime'] as const)
    assert.throws(()=>assertHoloCaptureState(kind,a,after),/geometry\/paint\/ancestor state moved/);
  const moved=structuredClone(after);moved.box[0]+=1;
  assert.throws(()=>assertHoloCaptureState('A',a,moved),/geometry\/paint\/ancestor state moved/);
  const clipped=structuredClone(after);clipped.ancestors[firstChanged].clipPath='inset(0)';
  assert.throws(()=>assertHoloCaptureState('A',a,clipped),/geometry\/paint\/ancestor state moved/);
  const individual=structuredClone(after);individual.ancestors[firstChanged].translate='1px';
  assert.throws(()=>assertHoloCaptureState('A',a,individual),/geometry\/paint\/ancestor state moved/);
  const replacement=structuredClone(after);replacement.ancestors[firstChanged].nodeId=999;
  assert.throws(()=>assertHoloCaptureState('A',a,replacement),/geometry\/paint\/ancestor state moved/);
  assert.throws(()=>assertHoloPeerState(a,b,a),/raw paint-only peer and restored context differ/);
});
