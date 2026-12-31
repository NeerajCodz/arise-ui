import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import PublicCard from '../../../handlers/card';
import { Card, type CardProps } from '../card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';

const render=(node:React.ReactElement)=>renderPipeableToString(node,renderToPipeableStream,30_000,'actual Tech Panel lights SSR timed out');
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const tokens=(tag:string)=>attr(tag,'class')?.split(/\s+/)??[];
const root=(html:string)=>{const m=html.match(/<div\b[^>]*data-type="[^"]+"[^>]*>/);assert.ok(m,'native Tech Card DIV');return m[0];};
const row=(html:string)=>{const m=html.match(/<div\b[^>]*data-tech-panel-power-row="[^"]*"[^>]*>/);assert.ok(m,'native in-flow Tech status row');return m[0];};
const lights=(html:string)=>Array.from(html.matchAll(/<span\b[^>]*--tp-power-[123][^>]*>/g),m=>m[0]);
const caller=<button type="button" data-tech-caller="yes" key="button">Caller action</button>;
const callerMarkup='<button type="button" data-tech-caller="yes">Caller action</button>';

test('actual public Tech Panel solid Card has an opt-in in-flow pointerless row with three four-pixel decorative lights',async()=>{
  const html=await render(<PublicCard version="tech-panel" type="solid" showLights asChild={false}>{caller}</PublicCard>);
  const host=root(html),frame=row(html),rowTokens=tokens(frame);
  assert.equal(attr(host,'data-type'),'solid');
  for(const t of ['bg-[var(--tp-inset)]','border','border-[var(--tp-accent)]','shadow-[inset_0_0_0_2px_var(--tp-inset-border)]'])assert.ok(tokens(host).includes(t),t+' original native tray');
  assert.ok(html.includes(callerMarkup)&&html.indexOf(frame)<html.indexOf(callerMarkup));
  assert.ok(rowTokens.includes('flex')&&rowTokens.includes('justify-end')&&rowTokens.includes('pointer-events-none'));
  assert.ok(!rowTokens.some(t=>['absolute','fixed','sticky','z-10','top-3','right-4'].includes(t)),'status row must not use external absolute geometry');
  const inner=html.match(/<div\b[^>]*aria-hidden="true"[^>]*>/)?.[0];assert.ok(inner);
  assert.equal((html.match(/aria-hidden="true"/g)??[]).length,1,'one decorative subtree; no native caller hiding');
  const dots=lights(html);assert.equal(dots.length,3);
  for(const [i,dot] of dots.entries()){
    const t=tokens(dot);assert.ok(t.includes('bg-[var(--tp-power-'+(i+1)+')]'));
    assert.ok(t.includes('h-1')&&t.includes('w-1')&&t.includes('shrink-0')&&t.includes('rounded-full'));
    assert.ok(t.includes('forced-colors:[forced-color-adjust:none]')&&t.includes('forced-colors:bg-[CanvasText]'));
  }
});

test('ordinary omitted/false lights, public Slot host, and legal raw caller HTML keep native content with no generated row',async()=>{
  for(const showLights of [undefined,false]){
    const html=await render(<PublicCard version="tech-panel" type="default" showLights={showLights}>{caller}</PublicCard>);
    assert.ok(html.includes(callerMarkup));assert.doesNotMatch(html,/data-tech-panel-power-row|--tp-power-[123]|aria-hidden="true"/);
  }
  for(const showLights of [false,true]){
    const html=await render(<PublicCard version="tech-panel" type="outline" asChild showLights={showLights}><section aria-label="Only caller" data-tech-slot="true">{caller}</section></PublicCard>);
    assert.match(html,/<section\b[^>]*data-type="outline"/);
    assert.match(html,/aria-label="Only caller"/);assert.ok(html.includes(callerMarkup));
    assert.doesNotMatch(html,/data-tech-panel-power-row|--tp-power-[123]|aria-hidden="true"/);
  }
  const raw={__html:'<p data-raw-native="yes">Raw native body</p>'};
  const direct=renderToStaticMarkup(<Card showLights dangerouslySetInnerHTML={raw} id="tech-raw-direct"/>);
  const publicRaw=await render(<PublicCard version="tech-panel" showLights dangerouslySetInnerHTML={raw} id="tech-raw-public"/>);
  for(const html of [direct,publicRaw]){
    assert.match(html,/<p data-raw-native="yes">Raw native body<\/p>/);
    assert.doesNotMatch(html,/data-tech-panel-power-row|--tp-power-[123]|aria-hidden="true"|Failed to load card/);
  }
});

test('ordinary Tech Panel keeps the same stable keyed caller-child fragment and native ref across optional row transitions',()=>{
  const children=[<input key="input" defaultValue="initial"/>,caller];
  const ref=React.createRef<HTMLDivElement>();
  const render=(Card as unknown as {render(props:CardProps,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<{children?:React.ReactNode;ref?:React.Ref<HTMLDivElement>}>}).render;
  const states=[render({children,showLights:false},ref),render({children,showLights:true},ref),render({children},ref)];
  for(const state of states){
    assert.equal(state.type,states[0].type);assert.equal(state.props.ref,ref);
    const body=state.props.children;assert.ok(React.isValidElement<{children?:React.ReactNode}>(body),'stable ordinary fragment');
    assert.equal(body.type,React.Fragment);assert.ok(Array.isArray(body.props.children));
    assert.equal(body.props.children[1],children,'caller nodes retain the same fragment slot regardless of lights');
  }
  const slot=render({children:caller,asChild:true,showLights:true},ref);assert.equal(slot.props.children,caller);
  const raw=render({showLights:true,dangerouslySetInnerHTML:{__html:'<p>raw</p>'}},ref);
  assert.equal(raw.props.children,undefined);
});

test('locked Tailwind compiles a native static in-flow row and documented four-pixel round lights with forced system paint',async()=>{
  const html=renderToStaticMarkup(<Card visualType="solid" showLights>{caller}</Card>);
  const req=createRequire(import.meta.url),base=readFileSync(req.resolve('tailwindcss/theme.css'),'utf8');
  const theme=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8').match(/@theme\s*\{[^}]*\}/)?.[0];
  assert.ok(theme);
  const css=(await compile(base+'\n'+theme+'\n@tailwind utilities;')).build([...tokens(row(html)),...lights(html).flatMap(tokens)]);
  assert.match(css,/\.pointer-events-none\s*\{\s*pointer-events:\s*none/);
  assert.match(css,/\.flex\s*\{\s*display:\s*flex/);assert.match(css,/\.justify-end\s*\{\s*justify-content:\s*flex-end/);
  assert.match(css,/\.h-1\s*\{\s*height:\s*calc\(var\(--spacing\)\s*\*\s*1\)/);
  assert.match(css,/\.w-1\s*\{\s*width:\s*calc\(var\(--spacing\)\s*\*\s*1\)/);
  assert.match(css,/\.shrink-0\s*\{\s*flex-shrink:\s*0/);
  assert.match(css,/\.rounded-full\s*\{\s*border-radius:/);
  assert.match(css,/@media \(forced-colors: active\)/);assert.match(css,/forced-color-adjust:\s*none/);assert.match(css,/background-color:\s*CanvasText/);
  assert.doesNotMatch(css,/position:\s*absolute|animation:/);
});

function luminance(value:string){
  let v:number[];
  if(/^#[\da-f]{6}$/i.test(value))v=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255);
  else {
    const m=value.match(/^hsl\(([-\d.]+)\s+([\d.]+)%\s+([\d.]+)%\)$/);assert.ok(m,'actual opaque Tech role '+value);
    const h=((Number(m[1])%360+360)%360)/60,s=Number(m[2])/100,l=Number(m[3])/100,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h%2-1)),n=l-c/2;
    const a=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];v=a.map(t=>t+n);
  }
  return v.reduce((n,t,i)=>n+[.2126,.7152,.0722][i]*(t<=.04045?t/12.92:((t+.055)/1.055)**2.4),0);
}
test('known default Tech Panel power-role dots contrast on documented opaque solid tray',()=>{
  const vars=createVariantCssVariables('default','tech-panel'),b=luminance(vars['--tp-inset']);
  for(const i of [1,2,3]){
    const ink=luminance(vars['--tp-power-'+i]),contrast=(Math.max(b,ink)+.05)/(Math.min(b,ink)+.05);
    assert.ok(contrast>=3,'known opaque solid tray dot '+i+' contrast '+contrast);
  }
});

test('actual Tech dot pixel oracle rejects missing, mismatched, low-contrast ink and an invalid quiet backing',async()=>{
  const {assertTechPanelDotPixels}=await import('../../../../../scripts/tech-panel-lights-browser.mjs');
  const quiet=[6,10,18,255],dots=[[0,255,136,255],[0,136,255,255],[255,170,0,255]];
  assert.ok(assertTechPanelDotPixels(dots,quiet,dots,quiet,'known').min>=3);
  assert.throws(()=>assertTechPanelDotPixels(dots.slice(1),quiet,dots,quiet,'missing'),/three physical/);
  const mismatch=structuredClone(dots);mismatch[1][0]+=12;
  assert.throws(()=>assertTechPanelDotPixels(mismatch,quiet,dots,quiet,'mismatch'),/does not match/);
  const low=structuredClone(dots);low[2]=[7,11,19,255];
  assert.throws(()=>assertTechPanelDotPixels(low,quiet,low,quiet,'low'),/contrast/);
  assert.throws(()=>assertTechPanelDotPixels(dots,[255,255,255,255],dots,quiet,'wrong backing'),/quiet native tray/);
});
