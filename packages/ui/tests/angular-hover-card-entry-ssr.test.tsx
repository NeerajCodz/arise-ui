import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Native from '../../../src/ui/components/angular-corner/hover-card';
import * as Public from '../../../src/ui/handlers/hover-card';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const host=(html:string)=>{
  const tags=[...html.matchAll(/<(?:div|section)\b[^>]*>/g)].map(m=>m[0]).filter(tag=>tag.includes('id="angular-hover"'));
  assert.equal(tags.length,1,'one actual native HoverCard Content');
  return tags[0];
};
const classes=(tag:string)=>(tag.match(/class="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"').split(/\s+/).filter(Boolean);
const css=async(tag:string)=>(await compile('@theme { --spacing:.25rem; } @tailwind utilities;')).build(classes(tag));
const renderNative=(props:Record<string,unknown>={},children:React.ReactNode=<p>Native detail</p>)=>renderToStaticMarkup(
  <Native.HoverCard open>
    <Native.HoverCardTrigger asChild><a href="/profile">Profile</a></Native.HoverCardTrigger>
    <Native.HoverCardContent id="angular-hover" {...props}>{children}</Native.HoverCardContent>
  </Native.HoverCard>);
const renderPublic=(effects:string,props:Record<string,unknown>={},children:React.ReactNode=<p>Native detail</p>)=>renderPipeableToString(
  <Public.HoverCard version="angular-corner" variant="primary" effects={effects} open>
    <Public.HoverCardTrigger asChild><a href="/profile">Profile</a></Public.HoverCardTrigger>
    <Public.HoverCardContent id="angular-hover" {...props}>{children}</Public.HoverCardContent>
  </Public.HoverCard>,renderToPipeableStream,15_000,'Angular HoverCard native SSR');

async function assertStock(html:string,enabled:boolean){
  const tag=host(html),compiled=await css(tag),tokens=classes(tag);
  assert.match(tag,/data-state="open"/);
  assert.match(html,/<a[^>]*href="\/profile"/);assert.match(html,/<p>Native detail<\/p>/);
  for(const token of ['cyber-shape-frame','[--cyber-border-width:1px]','[--corner:10px]',
    '[--cyber-cut-tl:var(--corner)]','[--cyber-cut-tr:var(--corner)]','[--cyber-cut-br:var(--corner)]','[--cyber-cut-bl:var(--corner)]',
    'z-50','w-64','p-4','shadow-md'])assert.ok(tokens.includes(token),token);
  assert.match(tag,new RegExp('data-arise-angular-hover-entry="'+(enabled?'on':'off')+'"'));
  assert.doesNotMatch(tag,/animate-in|animate-out|fade-out-0|zoom-in-95/);
  assert.match(compiled,/:where\(&\)::after[\s\S]*pointer-events: none;/);
  assert.match(compiled,/clip-path: polygon\(evenodd,var\(--_cyber-ring-outer\),var\(--_cyber-ring-inner\)\);/);
  assert.match(compiled,/transition: none;/);assert.match(compiled,/opacity: 0%;/);
  if(enabled){
    assert.match(compiled,/@media \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)[\s\S]*:where\(&\[data-state="?open"?\]\)::after[\s\S]*transition: opacity 160ms cubic-bezier\(.2,.7,.3,1\);/);
    assert.match(compiled,/@media \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)[\s\S]*@starting-style[\s\S]*opacity: 60%;/);
  }else assert.doesNotMatch(compiled,/transition:\s*opacity 160ms|@starting-style/);
  assert.doesNotMatch(compiled,/animation:|transform:|transition: (?!none|opacity 160ms)/);
}

test('Angular native HoverCard has one finite scoped accent rim entry only in ordinary Effects-on media',async()=>{
  await assertStock(renderNative({effects:'on'}),true);
  await assertStock(renderNative({effects:'off'}),false);
  await assertStock(renderNative({effects:'on',animated:false}),false);
});
test('Angular actual public native HoverCard passes Effects and keeps its ordinary caller anchor and native cut',async()=>{
  await assertStock(await renderPublic('on'),true);
  await assertStock(await renderPublic('off'),false);
  await assertStock(await renderPublic('on',{animated:false}),false);
});
test('Angular HoverCard caller-owned motion, shape, Slot, raw, retained and nonstock paint keep their existing host',async()=>{
  for(const [props,children] of [
    [{className:'after:bg-red-500 w-48'},<p>Caller</p>],
    [{className:'w-48'},<p>Caller</p>],
    [{style:{animation:'owned 1s',opacity:.8}},<p>Caller</p>],
    [{style:{clipPath:'inset(0)',border:'2px solid green'}},<p>Caller</p>],
    [{asChild:true},<section className="caller-slot">Caller</section>],
    [{dangerouslySetInnerHTML:{__html:'<strong>Raw</strong>'}},null],
    [{forceMount:true},<p>Retained</p>],
    [{uiType:'unstyled'},<p>Unstyled</p>],
  ] as const){
    for(const html of [renderNative(props,children),await renderPublic('on',props,children)]){
      const tag=host(html);
      assert.doesNotMatch(tag,/data-arise-angular-hover-entry|:where\(&amp;\)::after/);
      assert.ok(classes(tag).includes('data-[state=open]:animate-in'),'original legacy class preserved');
      if('asChild' in props)assert.match(tag,/<section\b[^>]*caller-slot/);
      if('dangerouslySetInnerHTML' in props)assert.match(html,/<strong>Raw<\/strong>/);
      if('style' in props){
        if('animation' in props.style){
          // Locked Radix Popper suppresses host animation until placement
          // during server rendering. Preserve the caller opacity and that
          // native pre-placement behavior, not a fabricated SSR animation.
          assert.match(tag,/style="[^"]*opacity:0.8/);assert.match(tag,/style="[^"]*animation:none/);
        }else assert.match(tag,/style="[^"]*clip-path:inset\(0\)/);
      }
    }
  }
});
