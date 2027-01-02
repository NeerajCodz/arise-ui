import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Avatar as Native, AvatarFallback as NativeFallback } from '../../../src/ui/components/terminal-window/avatar';
import { Avatar, AvatarFallback } from '../../../src/ui/handlers/avatar';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream,30_000,'actual Terminal public Avatar SSR');
const parts=(html:string)=>{
  const spans=[...html.matchAll(/<span\b[^>]*>/g)].map(x=>x[0]);
  assert.equal(spans.length,2,'one native Radix root and one visible fallback span');
  assert.match(html,/>CN<\/span><\/span>/);
  return spans;
};
const classes=(tag:string)=>(tag.match(/class="([^"]*)"/)?.[1]??'').split(/\s+/).filter(Boolean);
const root=(tag:string)=>{
  const tokens=classes(tag);
  assert.ok(['h-10','w-10','rounded-none','border','border-[var(--tm-phosphor)]','overflow-hidden'].every(c=>tokens.includes(c)),'original 40px Terminal native square');
};
const stock=(tag:string)=>{
  const tokens=classes(tag);
  assert.ok(['rounded-none','bg-[var(--tm-phosphor)]/10','text-[var(--tm-phosphor)]','font-mono','h-full','w-full'].every(c=>tokens.includes(c)),'native Terminal fallback fills the authored square with CRT ink');
  assert.ok(!tokens.includes('rounded-full')&&!tokens.includes('bg-muted'),'no generic circular face');
};
const legacy=(tag:string)=>{
  const tokens=classes(tag);
  assert.ok(['rounded-full','bg-muted','font-mono','text-xs'].every(c=>tokens.includes(c)),'explicit caller keeps original generic fallback contract');
  assert.ok(!tokens.includes('bg-[var(--tm-phosphor)]/10')&&!tokens.includes('text-[var(--tm-phosphor)]'));
};
const native=(effects:'on'|'off')=><Native effects={effects}><NativeFallback effects={effects}>CN</NativeFallback></Native>;
const publicNode=(effects:'on'|'off',variant='default',outer:React.ComponentProps<typeof Avatar>={},inner:React.ComponentProps<typeof AvatarFallback>={})=>
  <Avatar version="terminal-window" variant={variant} effects={effects} {...outer}><AvatarFallback {...inner}>CN</AvatarFallback></Avatar>;

test('stock actual Terminal native and lazy public Avatar fallback shares the authored square CRT face',async()=>{
  for(const effects of ['off','on'] as const){
    const direct=parts(renderToStaticMarkup(native(effects)));root(direct[0]);stock(direct[1]);
    for(const variant of ['default','primary','neutral','success','warning','destructive']){
      const [outer,inner]=parts(await render(publicNode(effects,variant)));
      root(outer);stock(inner);assert.ok(classes(inner).includes('text-xs'),'public fallback font size unchanged');
    }
  }
});
test('actual locked Terminal fallback CSS owns square radius and scoped translucent surface/ink',async()=>{
  const [outer,inner]=parts(await render(publicNode('off')));
  const req=createRequire(import.meta.url),css=(await compile(readFileSync(req.resolve('tailwindcss/theme.css'),'utf8')+'\n@tailwind utilities;')).build([...new Set([...classes(outer),...classes(inner)])]);
  assert.match(css,/\.rounded-none\s*\{\s*border-radius:\s*0;/);
  assert.match(css,/background-color:\s*color-mix\(in oklab,\s*var\(--tm-phosphor\) 10%,\s*transparent\)/);
  assert.match(css,/color:\s*var\(--tm-phosphor\);/);
  assert.doesNotMatch(css,/\.rounded-full\s*\{/);
});
test('explicit native caller-selected Terminal hosts, class/style, size and raw content preserve legacy fallback contract',async()=>{
  for(const [outer,inner] of [
    [{className:'caller-root rounded-lg'},{}],[{style:{borderRadius:7}},{}],[{size:'lg'},{}],
    [{},{className:'caller-fallback rounded-full bg-red-500 text-white'}],[{},{style:{borderRadius:9,backgroundColor:'red',color:'white'}}],
  ] as [React.ComponentProps<typeof Avatar>,React.ComponentProps<typeof AvatarFallback>][]){
    const html=await render(publicNode('off','default',outer,inner));const[,fallback]=parts(html);legacy(fallback);
    if(outer.className)assert.match(html,/caller-root/);
    if(inner.className)assert.match(html,/caller-fallback/);
    if(outer.style)assert.match(html,/border-radius:7px/);
    if(inner.style)assert.match(html,/border-radius:9px;background-color:red;color:white/);
  }
  const slotted=await render(<Avatar version="terminal-window" effects="off" asChild><section data-slot-root="kept"><AvatarFallback asChild><strong data-slot-fallback="kept">CN</strong></AvatarFallback></section></Avatar>);
  assert.match(slotted,/<section\b[^>]*data-slot-root="kept"/);
  const fallback=slotted.match(/<strong\b[^>]*>/)?.[0];assert.ok(fallback);legacy(fallback);assert.match(fallback,/data-slot-fallback="kept"/);
  const raw=await render(<Avatar version="terminal-window" effects="off"><AvatarFallback dangerouslySetInnerHTML={{__html:'<b data-raw="kept">CN</b>'}}/></Avatar>);
  const span=[...raw.matchAll(/<span\b[^>]*>/g)].at(-1)?.[0];assert.ok(span);legacy(span);assert.match(raw,/<b data-raw="kept">CN<\/b>/);
});
