import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { readFileSync } from 'node:fs';
import { renderToPipeableStream,renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { Card } from '../card';

const rootClass=(html:string)=>html.match(/^<div\b[^>]*\bclass="([^"]*)"/)?.[1] ?? '';
const child=<button type="button" name="native" value="original">Native action</button>;
const focused='arise-ghost-card';

test('Ghost native Card exposes a child-focus surface without adding a root role, tab stop or wrapper',async()=>{
  for(const effects of ['off','on'] as const) {
    const native=renderToStaticMarkup(<Card effects={effects}>{child}</Card>);
    assert.ok(rootClass(native).split(/\s+/).includes(focused),'actual Ghost root lacks native child-focus materialization hook');
    assert.doesNotMatch(native.slice(0,native.indexOf('>')), /\b(?:role|tabindex)=/i);
    assert.match(native,/<button(?=[^>]* type="button")(?=[^>]* name="native")(?=[^>]* value="original")[^>]*>Native action<\/button><\/div>$/);
    assert.match(rootClass(native),/\bborder-transparent\b/);
    assert.match(rootClass(native),/\bbg-transparent\b/);
    assert.match(rootClass(native),/hover:bg-\[var\(--gh-surface\)\]/);
  }
  for(const type of ['default','outline','solid'] as const) {
    const html=await renderPipeableToString(<PublicCard version="ghost" effects="off" type={type}>{child}</PublicCard>,renderToPipeableStream);
    assert.match(html,/<div\b[^>]*\bclass="[^"]*\barise-ghost-card\b[^"]*"/);
    assert.match(html,/<button(?=[^>]* type="button")(?=[^>]* name="native")(?=[^>]* value="original")[^>]*>Native action<\/button>/);
    assert.doesNotMatch(html,/Failed to load card/);
  }
});

test('Ghost keeps real caller outline, focus props, native ref and raw HTML',()=>{
  const ref=React.createRef<HTMLDivElement>();
  const style={outline:'3px dashed rgb(10, 20, 30)',outlineOffset:4} as const;
  const render=(Card as unknown as {render:(props:React.ComponentProps<typeof Card>,ref:React.ForwardedRef<HTMLDivElement>)=>React.ReactElement<{ref:typeof ref,style:React.CSSProperties,children:React.ReactNode}>}).render;
  const node=render({effects:'off',style,children:child},ref);
  assert.equal(node.props.ref,ref);assert.equal(node.props.style,style);assert.equal(node.props.children,child);
  const raw=renderToStaticMarkup(<Card effects="off" style={style} role="group" tabIndex={0}
     className="focus-within:outline-4 focus-within:outline-red-600"
     dangerouslySetInnerHTML={{__html:'<input name="raw" value="caller">'}}/>);
  assert.match(raw,/role="group" tabindex="0"/);
  assert.match(raw,/focus-within:outline-4 focus-within:outline-red-600/);
  assert.match(raw,/outline:3px dashed rgb\(10, 20, 30\);outline-offset:4px/);
  assert.match(raw,/<input name="raw" value="caller">/);
});

test('Ghost FX off is static and locked utilities make reduced motion and forced colors static without deleting focus paint',async()=>{
  const off=rootClass(renderToStaticMarkup(<Card effects="off">{child}</Card>)).split(/\s+/);
  const on=rootClass(renderToStaticMarkup(<Card effects="on">{child}</Card>)).split(/\s+/);
  assert.ok(!off.includes('transition-all'),'Ghost FX-off native root must not animate');
  assert.ok(on.includes('transition-all'),'enabled Ghost hover transition was lost');
  const css=(await compile('@tailwind utilities;')).build(on).replace(/\s+/g,' ');
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition-property: none;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*transition-property: none;/);
});

test('Ghost native focus paint is component-layer only, with existing qualified ring and forced system ink',()=>{
  const main=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8');
  assert.match(main,/@import "\.\/ui\/components\/ghost\/card-focus\.css";/,'published stylesheet does not include the Ghost native focus rule');
  const css=readFileSync(new URL('../card-focus.css',import.meta.url),'utf8');
  assert.match(css,/@layer components\s*\{\s*:where\(\.arise-ghost-card:focus-within\)\s*\{\s*outline: 2px solid var\(--df-ring, #f1f7ff\);\s*outline-offset: 2px;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(\.arise-ghost-card:focus-within\)\s*\{\s*outline-color: Highlight;/);
  assert.doesNotMatch(css,/!important|forced-color-adjust:\s*none/);
  const ink=createVariantCssVariables('default','ghost')['--df-ring'];
  assert.equal(ink,'#94a3b8');
  const lin=(u:number)=>u<=.04045?u/12.92:((u+.055)/1.055)**2.4;
  const luminance=(h:string)=>[.2126,.7152,.0722].reduce((l,w,i)=>l+w*lin(parseInt(h.slice(1+i*2,3+i*2),16)/255),0);
  const ratio=(a:string,b:string)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  assert.ok(ratio(ink,'#19313b')>=3,'existing qualified Ghost ring fails known bright dark gallery surface');
});

test('Ghost actual focus paint oracle rejects missing edges, unrelated paint, and failed restoration',async()=>{
  const { ghostOutlineProbes,assertGhostOutlinePixels }=await import('../../../../../scripts/ghost-card-focus-browser.mjs');
  const probes=ghostOutlineProbes([20,20,120,80]),bg=[25,49,59],ink=[148,163,184,255];
  const rest=probes.map(row=>row.points.map(()=>bg.slice()));
  const focus=probes.map(row=>row.points.map((_,i)=>i===2||i===3?ink.slice(0,3):bg.slice()));
  const accepted=assertGhostOutlinePixels(probes,rest,focus,structuredClone(rest),ink);
  assert.deepEqual([accepted.profiles,accepted.minWidth,accepted.maxWidth],[12,2,2]);
  assert.ok(accepted.minContrast>=3);
  const missing=structuredClone(focus);missing[0]=structuredClone(rest[0]);
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,missing,rest,ink),/wrong native Ghost outline/);
  const spill=structuredClone(focus);spill[0][7]=ink.slice(0,3);
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,spill,rest,ink),/outside native outline/);
  const changed=structuredClone(rest);changed[0][0][0]++;
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,focus,changed,ink),/did not restore/);
});

test('Ghost forced outline measures translucent native Highlight against the actual backing',async()=>{
  const { ghostOutlineProbes,assertGhostOutlinePixels }=await import('../../../../../scripts/ghost-card-focus-browser.mjs');
  const probes=ghostOutlineProbes([20,20,120,80]),bg=[255,255,255],systemInk=[0,40,180,204];
  const rest=probes.map(row=>row.points.map(()=>bg.slice()));
  const paint=(ink:number[])=>probes.map(row=>row.points.map((_,i)=>i===2||i===3
    ? ink.slice(0,3).map((c,j)=>Math.round(bg[j]+(c-bg[j])*ink[3]/255)) : bg.slice()));
  const actual=paint(systemInk);
  const accepted=assertGhostOutlinePixels(probes,rest,actual,structuredClone(rest),systemInk,true);
  assert.deepEqual([accepted.profiles,accepted.minWidth,accepted.maxWidth],[12,2,2]);
  assert.ok(accepted.minContrast>=3);
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,actual,rest,systemInk),/qualified focus paint is opaque/);
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,actual,rest,[0,40,180,0],true),/must have positive alpha/);
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,paint([0,40,180,102]),rest,systemInk,true),/wrong native Ghost outline/);
  const lowContrast=[210,215,220,204];
  assert.throws(()=>assertGhostOutlinePixels(probes,rest,paint(lowContrast),rest,lowContrast,true),/below 3:1/);
});

test('Ghost forced outside-paint diagnostics preserve the original strict verdict',async()=>{
  const { ghostOutlineProbes,ghostOutsidePaintDiff,diagnoseGhostForcedSpill,assertGhostOutlinePixels }=await import('../../../../../scripts/ghost-card-focus-browser.mjs');
  const probes=ghostOutlineProbes([20,20,120,80]), quiet=[255,255,255], ink=[0,40,180,204];
  const a=probes.map(row=>row.points.map(()=>quiet.slice()));
  const b=structuredClone(a);
  b[0][6]=[250,254,255];
  b[0][2]=[0,0,0];
  b[0][7]=[253,255,255];
  assert.deepEqual(ghostOutsidePaintDiff(probes,a,b),[{edge:'top',profile:0,offset:6,point:probes[0].points[6],quiet,
    focused:[250,254,255],delta:[-5,-1,0],maximum:5}]);
  let original: unknown;
  assert.throws(()=>assertGhostOutlinePixels(probes,a,b,a,ink,true),error=>{
    original=error;
    return error instanceof Error&&error.message.startsWith('unexpected Ghost paint outside native outline ');
  });
  let captures=0,reports=0;
  await assert.rejects(()=>diagnoseGhostForcedSpill(original,true,async()=>{captures++;}),error=>error===original);
  await assert.rejects(()=>diagnoseGhostForcedSpill(original,true,async()=>{captures++;throw new Error('diagnostic failure');},
    ()=>{reports++;throw new Error('report failure');}),error=>error===original);
  await assert.rejects(()=>diagnoseGhostForcedSpill(original,false,async()=>{captures++;}),error=>error===original);
  const other=new Error('unrelated failure');
  await assert.rejects(()=>diagnoseGhostForcedSpill(other,true,async()=>{captures++;}),error=>error===other);
  assert.deepEqual([captures,reports],[2,1]);
});

test('Ghost powered forced paint retains strict physical coverage and proves only measured ambient with a filter-only peer',async()=>{
  const { ghostOutlineProbes,assertGhostPoweredFocusPixels,assertGhostOutlinePixels,assertGhostFilterControl }=await import('../../../../../scripts/ghost-card-focus-browser.mjs');
  const probes=ghostOutlineProbes([20,20,120,80]),ink=[5,0,70,204],quiet=[255,255,255];
  const a=probes.map(p=>p.points.map(()=>quiet.slice()));
  const b=structuredClone(a);
  for(const profile of b)for(const i of [2,3])profile[i]=[55,51,107];
  const power=structuredClone(b);power[0][6]=[251,254,255];
  assert.throws(()=>assertGhostOutlinePixels(probes,a,power,a,ink,true),/unexpected Ghost paint outside/);
  const natural=assertGhostPoweredFocusPixels(probes,a,power,a,ink);
  assert.ok(natural.minWidth>=2&&natural.maxWidth<=2.55&&natural.minContrast>=3);
  assert.equal(assertGhostOutlinePixels(probes,a,b,a,ink,true).minWidth,2);
  const missing=structuredClone(power);missing[0][2]=quiet;missing[0][3]=quiet;
  assert.throws(()=>assertGhostPoweredFocusPixels(probes,a,missing,a,ink),/wrong native Ghost outline/);
  const restored=structuredClone(a);restored[0][0][0]--;
  assert.throws(()=>assertGhostPoweredFocusPixels(probes,a,power,restored,ink),/did not restore/);
  const owner={same:true,filterTransition:false,filter:'drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)',style:'--custom: yes;',
    otherInline:[['--custom','yes','']],ownerBox:[20,20,120,80],rootBox:[20,20,120,80],childBox:[40,40,100,60],
    originBox:[20,0,120,10],viewport:[320,900],scroll:[0,10]};
  const states=[{focus:false,ink:[0,0,0,255]},{focus:true,ink},{focus:false,ink:[0,0,0,255]}];
  const n={owner,states,outsideMax:4};
  const i={owner:{...owner,filter:'none',style:'--custom: yes; filter: none !important;'},states,outsideMax:0};
  assert.deepEqual(assertGhostFilterControl(n,i,owner),{naturalOutsideMax:4,isolatedOutsideMax:0,filter:owner.filter});
  assert.throws(()=>assertGhostFilterControl(n,{...i,outsideMax:3},owner),/outside native paint/);
  assert.throws(()=>assertGhostFilterControl(n,{...i,owner:{...i.owner,filterTransition:true}},owner),/sampled a running transition/);
  assert.throws(()=>assertGhostFilterControl(n,{...i,owner:{...i.owner,childBox:[41,40,100,60]}},owner),/changed other native owner/);
  assert.throws(()=>assertGhostFilterControl(n,{...i,states:[...states.slice(0,1),{...states[1],ink:[5,0,72,255]},states[2]]},owner),/changed actual focus\/ink\/geometry/);
  assert.throws(()=>assertGhostFilterControl(n,i,{...owner,style:'--custom: no;'}),/did not restore exactly/);
  assert.throws(()=>assertGhostFilterControl(n,{...i,owner:{...i.owner,filter:owner.filter}},owner),/failed to isolate/);
});
