import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { Writable } from 'node:stream';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Switch } from '../../../src/ui/components/glass-morphism/switch';
import { Switch as PublicSwitch } from '../../../src/ui/handlers/switch';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';

const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const tokenList=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(m=>m[1].replaceAll('&amp;','&').split(/\s+/));
const tag=(html:string)=>html.match(/<button\b[^>]*>/)?.[0]??'';
const attr=(html:string,key:string)=>html.match(new RegExp('\\s'+key+'="([^"]*)"'))?.[1];
const pipe=(element:React.ReactElement)=>new Promise<string>((resolve,reject)=>{
  let html='',failed=false;const dst=new Writable({write(chunk,_encoding,next){html+=String(chunk);next();}});
  dst.on('finish',()=>{if(!failed)resolve(html);});dst.on('error',reject);
  const stream=renderToPipeableStream(element,{onAllReady(){if(!failed)stream.pipe(dst);},onError(error){failed=true;reject(error);}});
});
const rgb=(hex:string)=>{assert.match(hex,/^#[0-9a-f]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));};
const hsl=(value:string)=>{const match=/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);assert.ok(match);const hue=+match[1],s=+match[2]/100,l=+match[3]/100,a=s*Math.min(l,1-l);return [0,8,4].map(n=>{const k=(n+hue/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))));});};
const lum=(p:number[])=>p.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const contrast=(a:number[],b:number[])=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const composite=(a:number[],b:number[],alpha:number)=>a.map((v,i)=>Math.round(v*alpha+b[i]*(1-alpha)));

test('Glass original 44x24 capsule, 20px native thumb/travel and FormData proxy render for every opaque variant',async()=>{
  for(const variant of variants)for(const defaultChecked of [false,true]){
    const props={variant,defaultChecked,id:'glass-choice',name:'glass',value:'yes',required:true} as const;
    const form=(child:React.ReactElement)=><form><label htmlFor="glass-choice">Glass</label>{child}</form>;
    for(const html of [renderToStaticMarkup(form(<Switch {...props}/>)),await pipe(form(<PublicSwitch version="glass-morphism" {...props}/>))]){
      const button=tag(html),state=defaultChecked?'checked':'unchecked';
      assert.deepEqual(['type','role','aria-checked','aria-required','data-state','value'].map(n=>attr(button,n)),['button','switch',String(defaultChecked),'true',state,'yes']);
      assert.match(html,/<label for="glass-choice">/);
      const proxy=html.match(/<input\b[^>]*>/g)??[];assert.equal(proxy.length,1);
      assert.deepEqual(['type','name','value','aria-hidden','tabindex','required','checked'].map(n=>attr(proxy[0],n)),['checkbox','glass','yes','true','-1','',defaultChecked?'':undefined]);
      const cls=tokenList(html);
      for(const t of ['[:where(&)]:h-6','[:where(&)]:w-11','[:where(&)]:rounded-full','[:where(&)]:border-2','h-5','w-5','data-[state=checked]:translate-x-5','data-[state=unchecked]:translate-x-0','shadow-lg','backdrop-blur-md','transition-colors','transition-transform'])assert.ok(cls.includes(t),t);
      assert.ok(cls.includes(variant==='inverse'?'[:where(&[data-state=unchecked])]:[background-color:var(--df-ring)]':'[:where(&[data-state=unchecked])]:[background-color:var(--df-text)]'));
      assert.ok(cls.includes('[:where(&[data-state=checked])]:[background-color:var(--df-accent-foreground,#ffffff)]'));
      assert.equal((html.match(/<span\b[^>]*data-state=/g)||[]).length,1,'one actual native thumb');
    }
  }
  assert.match(await pipe(<PublicSwitch version="glass-morphism" animated={false}/>),/data-arise-switch-motion="static"/);
  assert.match(await pipe(<PublicSwitch version="glass-morphism"/>),/data-arise-switch-motion="auto"/);
});

test('Glass keeps authored translucency and qualifies actual stock thumb, rim and system roles',async()=>{
  const html=renderToStaticMarkup(<><Switch variant="default"/><Switch variant="inverse" defaultChecked/></>);
  const css=(await compile('@theme { --spacing:.25rem; --blur-md:12px; --shadow-lg:0 10px 15px #0002; --default-transition-duration:150ms; } @tailwind utilities;')).build([...new Set(tokenList(html))]);
  for(const rule of ['border-color: var(--df-ring,var(--gl-glass-border))','background-color: color-mix(in oklab, var(--df-accent) 80%, transparent)','background-color: color-mix(in oklab, var(--gl-glass-bg) 30%, transparent)','background-color: var(--df-accent-foreground,#ffffff)','background-color: var(--df-text)','background-color: var(--df-ring)','outline-offset: 2px','outline-color: Highlight','background-color: ButtonFace','background-color: ButtonText','forced-color-adjust: none','backdrop-filter: none'])assert.ok(css.includes(rule),rule);
  const lines=css.split('\n'),loc=(value:string)=>lines.findIndex(line=>line.trim().startsWith(value)),last=(value:string)=>lines.reduce((index,line,i)=>line.trim().startsWith(value)?i:index,-1);
  for(const [normal,system] of [['border-color: var(--df-ring,var(--gl-glass-border))','border-color: ButtonText'],['outline-color: var(--df-ring,var(--gl-accent))','outline-color: Highlight'],['background-color: var(--df-accent-foreground,#ffffff)','background-color: ButtonText'],['background-color: color-mix(in oklab, var(--df-accent) 80%, transparent)','background-color: ButtonFace']])assert.ok(loc(normal)>=0&&loc(system)>loc(normal),system);
  for(const [normal,system] of [['background-color: color-mix(in oklab, var(--gl-glass-bg) 30%, transparent)','background-color: ButtonFace'],['background-color: var(--df-text)','background-color: ButtonText'],['background-color: var(--df-ring)','background-color: ButtonText'],['backdrop-filter: var(','backdrop-filter: none']])assert.ok(loc(normal)>=0&&last(system)>loc(normal),normal);

  for(const variant of variants){
    const v=createVariantCssVariables(variant,'glass-morphism');
    assert.equal(v['--gl-glass-bg'],'hsl(225 40% 8%)');
    const off=hsl(v['--gl-glass-bg']),accent=rgb(v['--df-accent']),ring=rgb(v['--df-ring']),offInk=rgb(variant==='inverse'?v['--df-ring']:v['--df-text']),onInk=rgb(v['--df-accent-foreground']);
    for(const backing of [[10,14,20],[28,28,34],[25,49,59]])assert.ok(contrast(offInk,composite(off,backing,.3))>=3&&contrast(onInk,composite(accent,backing,.8))>=3&&contrast(ring,backing)>=3,variant+' bundled opaque backing');
  }
});

test('Glass nonstock and soft retain original skin; native caller Slot/raw/type/inline ownership preserved',async()=>{
  const legacy='peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--df-accent)]/80 data-[state=unchecked]:bg-[var(--gl-glass-bg)]/30 data-[state=unchecked]:border-[var(--gl-glass-border)]/30 border-solid';
  for(const variant of ['danger-soft','warning-soft','success-soft','custom'])for(const visualType of [undefined,'default','outline','solid','neutral','custom','unstyled'])for(const defaultChecked of [false,true]){
    const html=renderToStaticMarkup(<Switch variant={variant} visualType={visualType} defaultChecked={defaultChecked}/>);
    assert.equal(attr(tag(html),'class'),legacy);assert.ok(tokenList(html).includes('bg-[var(--df-text)]'));
  }
  const leaf=<button data-caller-owner="yes" type="button"><span>caller leaf</span></button>,raw={__html:'<span data-raw>raw</span>'};
  for(const html of [renderToStaticMarkup(<Switch asChild variant="primary">{leaf}</Switch>),await pipe(<PublicSwitch asChild version="glass-morphism" variant="primary">{leaf}</PublicSwitch>)]){
    assert.match(html,/<button[^>]*data-caller-owner="yes"/);assert.match(html,/<span>caller leaf<\/span>/);assert.ok(!html.includes('pointer-events-none block h-5')&&!html.includes('data-arise-switch-motion'));
  }
  for(const html of [renderToStaticMarkup(<Switch variant="primary" dangerouslySetInnerHTML={raw}/>),await pipe(<PublicSwitch version="glass-morphism" variant="primary" dangerouslySetInnerHTML={raw}/>)]){assert.match(html,/<span data-raw>raw<\/span>/);assert.ok(!html.includes('pointer-events-none block h-5'));}
  const caller=renderToStaticMarkup(<Switch variant="primary" type="submit" className="rounded-none bg-black" style={{backgroundColor:'#ff00ff'}}/>);
  assert.match(tag(caller),/type="submit"/);assert.match(tag(caller),/background-color:#ff00ff/);assert.ok(tokenList(caller).includes('rounded-none')&&tokenList(caller).includes('bg-black'));
});
