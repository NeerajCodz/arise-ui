import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { cn } from '@/lib/utils';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { VARIANTS } from '../../../types/common';
import { Card } from '../card';

const own='text-[color:var(--df-accent-foreground)]';
const solidPaint='bg-[var(--cp-accent)] border border-[var(--cp-accent)]';
const base='transition-all duration-75 relative font-mono';
const children=<><input type="text" defaultValue="native"/><button type="button">Action</button></>;
const classes=(html:string)=>html.match(/\bclass="([^"]*)"/)?.[1]??'';
const hasInk=(html:string)=>classes(html).split(/\s+/).includes(own);

test('Compact solid native Card separates its existing accent fill from readable provider ink without changing edge or content',async()=>{
  const direct=renderToStaticMarkup(<Card type="solid" data-owner="native">{children}</Card>);
  assert.ok(classes(direct).includes(solidPaint));assert.ok(hasInk(direct),'Compact solid native ink must not be its own accent fill');
  assert.ok(!classes(direct).split(/\s+/).includes('text-[var(--cp-accent)]'));assert.match(direct,/data-type="solid"/);
  assert.match(direct,/<input type="text" value="native"\/>/);assert.match(direct,/<button type="button">Action<\/button>/);
  for(const variant of VARIANTS){
    const html=await renderPipeableToString(<PublicCard version="compact" type="solid" variant={variant}>{children}</PublicCard>,renderToPipeableStream);
    assert.ok(classes(html).includes(solidPaint)&&hasInk(html));assert.match(html,/data-type="solid"/);assert.match(html,/<button type="button">Action<\/button>/);
    assert.doesNotMatch(html,/Failed to load card/);
  }
});

test('actual Compact provider accent and foreground are paired; ten opaque known roles meet required contrast, softened roles remain contextual',()=>{
  const lum=(values:number[])=>values.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  const hex=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
  const ratio=(a:number[],b:number[])=>{const l=[lum(a),lum(b)];return (Math.max(...l)+.05)/(Math.min(...l)+.05);};
  const opaque=[],translucent=[];
  for(const role of VARIANTS){
    const t=createVariantCssVariables(role,'compact'),fill=t['--cp-accent'],ink=t['--df-accent-foreground'];
    assert.equal(fill,t['--df-accent'],role+' actual provider accent pair');
    if(/^#[0-9a-f]{6}$/i.test(fill)){assert.match(ink,/^#(?:000000|ffffff)$/i);assert.ok(ratio(hex(fill),hex(ink))>=4.5,role);opaque.push(role);}
    else{
      // Known dark docs backing only, never an arbitrary transparent Surface
      // guarantee. The existing provider intentionally returns white fallback.
      const rgba=fill.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);assert.ok(rgba);assert.equal(ink,'#ffffff');
      const alpha=Number(rgba[4]),back=hex('#19313b'),composite=back.map((v,i)=>Number(rgba[1+i])/255*alpha+v*(1-alpha));
      assert.ok(alpha>0&&alpha<1&&ratio(composite,hex(ink))>=4.5);translucent.push(role);
    }
  }
  assert.equal(opaque.length,10);assert.deepEqual(translucent,['danger-soft','warning-soft','success-soft']);
});

test('new Compact solid ink defers only to caller-owned ordinary or Slot text color utilities',()=>{
  for(const caller of ['text-white','text-[var(--caller-ink)]','text-[color:rgb(12,34,56)]','[color:blue]','text-white!','!text-white']){
    const other='font-bold text-lg bg-transparent border-0';
    const html=renderToStaticMarkup(<Card type="solid" className={caller+' '+other}>{children}</Card>);
    assert.ok(!hasInk(html),'generated solid color must defer to caller '+caller);assert.ok(classes(html).includes(caller+' '+other));
    assert.ok(classes(html).includes(solidPaint),'existing non-ink solid styles must remain');
  }
  const ordinary=renderToStaticMarkup(<Card type="solid" className="text-lg hover:text-white font-bold caller-class">{children}</Card>);
  assert.ok(hasInk(ordinary),'text size and state-specific color do not override ordinary base ink');assert.ok(classes(ordinary).includes('text-lg hover:text-white font-bold caller-class'));
  const slot=renderToStaticMarkup(<Card type="solid" asChild className="text-lg font-bold"><section className="text-black child-class" data-owner="caller">{children}</section></Card>);
  assert.match(slot,/^<section\b/);assert.match(slot,/data-owner="caller"/);assert.ok(!hasInk(slot));assert.ok(classes(slot).includes('text-lg font-bold text-black child-class'));
  assert.ok(classes(slot).includes(solidPaint));assert.equal((slot.match(/<section\b/g)||[]).length,1);
  const childSize=renderToStaticMarkup(<Card type="solid" asChild><section className="text-lg font-bold">{children}</section></Card>);assert.ok(hasInk(childSize));
});

test('Compact native ordinary and Slot caller inline style, content, host attributes and ref are forwarded rather than lost',async()=>{
  const style={color:'rgb(12, 34, 56)',backgroundColor:'rgb(66, 77, 88)',borderWidth:3,borderStyle:'double',clipPath:'none'} as const;
  for(const type of ['default','outline','solid'] as const){
    const html=renderToStaticMarkup(<Card type={type} style={style} role="group" tabIndex={0}>{children}</Card>);
    assert.match(html,/role="group" tabindex="0"/);assert.match(html,/style="color:rgb\(12, 34, 56\);background-color:rgb\(66, 77, 88\);border-width:3px;border-style:double;clip-path:none"/);
  }
  const child=<section data-owner="caller" style={{color:'rgb(90, 12, 34)',borderWidth:4}}>{children}</section>;
  const slot=renderToStaticMarkup(<Card type="solid" asChild style={style}>{child}</Card>);
  assert.match(slot,/^<section\b/);assert.match(slot,/data-owner="caller"/);assert.match(slot,/color:rgb\(90, 12, 34\)/);assert.match(slot,/background-color:rgb\(66, 77, 88\)/);
  assert.match(slot,/border-width:4px/);assert.match(slot,/border-style:double/);assert.doesNotMatch(slot,/color:rgb\(12, 34, 56\)/);
  const publicSlot=await renderPipeableToString(<PublicCard version="compact" type="solid" asChild style={style}>{child}</PublicCard>,renderToPipeableStream);
  assert.match(publicSlot,/<section\b/);assert.match(publicSlot,/background-color:rgb\(66, 77, 88\)/);assert.match(publicSlot,/border-width:4px/);
  const ref=React.createRef<HTMLDivElement>();type Native={ref:React.Ref<HTMLDivElement>;style:React.CSSProperties;children:React.ReactNode;asChild?:boolean};
  const render=(Card as unknown as {render(props:React.ComponentProps<typeof Card>,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<Native>}).render;
  const node=render({type:'solid',asChild:true,style,children:child},ref);assert.equal(node.props.ref,ref);assert.equal(node.props.style,style);assert.equal(node.props.children,child);assert.equal(node.props.asChild,true);
});

test('every non-solid Compact visual class remains byte-identical when caller did not supply style',()=>{
  const legacy={
    default:'bg-[var(--cp-bg)] border border-[var(--cp-border)] text-[var(--text-primary)] shadow-sm',outline:'bg-transparent border border-[var(--cp-accent)] text-[var(--cp-accent)]',
    ghost:'bg-transparent border-none text-[var(--text-primary)]',inverse:'bg-[var(--cp-accent)] border border-[var(--cp-bg)] text-[var(--cp-bg)]',
    contrast:'bg-[var(--cp-bg)] border border-[var(--cp-accent)] text-white',soft:'bg-[var(--cp-accent)]/10 border border-[var(--cp-accent)]/20 text-[var(--text-primary)]',
    neutral:'bg-[var(--cp-bg)] border border-[var(--cp-border)] text-[var(--text-secondary)]',subtle:'bg-[var(--cp-bg)]/50 border-none text-[var(--text-secondary)]',
    elevated:'bg-[var(--cp-bg)] border border-[var(--cp-border)] text-[var(--text-primary)] shadow-[0_4px_20px_rgba(0,0,0,0.5)]',flat:'bg-transparent border-none text-[var(--text-primary)] p-0',
    tinted:'bg-[var(--cp-accent)]/20 border border-[var(--cp-accent)]/30 text-[var(--cp-accent)]',link:'bg-transparent border-none text-[var(--cp-accent)] hover:underline p-0',
    disabled:'bg-[var(--cp-bg)] border border-[var(--cp-border)]/50 text-[var(--text-muted)] opacity-50 cursor-not-allowed',unstyled:'',
  } as const;
  for(const type of Object.keys(legacy) as Array<keyof typeof legacy>){
    const html=renderToStaticMarkup(<Card type={type} className="caller-class">Native</Card>);
    assert.equal(classes(html),cn(base,legacy[type],' p-4 text-base','caller-class'));assert.ok(!hasInk(html));
  }
});

test('locked Tailwind compiles the same Compact native accent fill/edge and independent color-typed foreground',async()=>{
  const html=renderToStaticMarkup(<Card type="solid">Native</Card>),css=(await compile('@tailwind utilities;')).build(classes(html).split(/\s+/).filter(Boolean)).replace(/\s+/g,' ');
  assert.match(css,/background-color: var\(--cp-accent\)/);assert.match(css,/border-color: var\(--cp-accent\)/);assert.match(css,/border-width: 1px/);
  assert.match(css,/color: var\(--df-accent-foreground\)/);assert.ok(!classes(html).split(/\s+/).includes('text-[var(--cp-accent)]'));
});

test('Compact actual solid silhouette oracle requires all native corners/edges, same accent fill, clear surroundings and exact restoration',async()=>{
  const {compactSolidProbes,assertCompactSolidPixels}=await import('../../../../../scripts/compact-card-ink-browser.mjs');
  const probes=compactSolidProbes([20,30,220,130]),fill=[100,116,139,255],back=[28,28,34];
  const quiet=probes.map(p=>p.points.map(()=>back.slice())),natural=probes.map(p=>p.points.map(()=>p.kind==='clear'?back.slice():fill.slice(0,3)));
  const result=assertCompactSolidPixels(probes,natural,quiet,structuredClone(natural),fill);
  assert.equal(result.joins,4);assert.deepEqual(result.backing,fill.slice(0,3));assert.ok(result.minVisibleDelta>=12);
  const corner=probes.findIndex(p=>p.kind==='join'),gap=structuredClone(natural);gap[corner]=quiet[corner].map(v=>v.slice());
  assert.throws(()=>assertCompactSolidPixels(probes,gap,quiet,structuredClone(gap),fill),/gap/);
  const clear=probes.findIndex(p=>p.kind==='clear'),wrong=structuredClone(natural);wrong[clear][0]=fill.slice(0,3);
  assert.throws(()=>assertCompactSolidPixels(probes,wrong,quiet,structuredClone(wrong),fill),/unexpected/);
  const restored=structuredClone(natural);restored[corner][0][0]++;assert.throws(()=>assertCompactSolidPixels(probes,natural,quiet,restored,fill),/restored/);
});
