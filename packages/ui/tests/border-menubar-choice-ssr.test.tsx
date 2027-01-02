import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Native from '../../../src/ui/components/border/menubar';
import * as Public from '../../../src/ui/handlers/menubar';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const ids=['unchecked','checked','mixed','locked','radio-a','radio-b'];
const tag=(html:string,id:string)=>{
  const found=[...html.matchAll(/<[a-z][^>]*>/gi)].map(m=>m[0]).filter(t=>t.includes('data-probe="'+id+'"'));
  assert.equal(found.length,1,'one actual native '+id);return found[0];
};
const attr=(t:string,name:string)=>t.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1];
const classes=(t:string)=>(attr(t,'class')??'').replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/).filter(Boolean);
const row=(html:string,id:string)=>{
  const start=html.indexOf(tag(html,id)),at=ids.indexOf(id),next=ids[at+1];
  return html.slice(start,next?html.indexOf(tag(html,next)):undefined);
};
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const fixture=(C:typeof Native|typeof Public,versioned:boolean)=><C.Menubar value="file" {...(versioned?{version:'border',effects:'off'}:{})}>
  <C.MenubarMenu value="file"><C.MenubarTrigger data-probe="trigger">File</C.MenubarTrigger>
    <C.MenubarContent forceMount data-probe="content">
      <C.MenubarItem data-probe="action">Open</C.MenubarItem>
      <C.MenubarCheckboxItem data-probe="unchecked" checked={false}>Unchecked</C.MenubarCheckboxItem>
      <C.MenubarCheckboxItem data-probe="checked" checked>Checked</C.MenubarCheckboxItem>
      <C.MenubarCheckboxItem data-probe="mixed" checked="indeterminate">Mixed</C.MenubarCheckboxItem>
      <C.MenubarCheckboxItem data-probe="locked" checked disabled>Locked</C.MenubarCheckboxItem>
      <C.MenubarRadioGroup value="a"><C.MenubarRadioItem value="a" data-probe="radio-a">A</C.MenubarRadioItem>
        <C.MenubarRadioItem value="b" data-probe="radio-b">B</C.MenubarRadioItem></C.MenubarRadioGroup>
    </C.MenubarContent>
  </C.MenubarMenu>
</C.Menubar>;

test('Border native Menubar choice rows register only themselves, and native indicator presence follows real checked state',async()=>{
  for(const html of [renderToStaticMarkup(fixture(Native,false)),await render(fixture(Public,true))]){
    assert.match(html,/role="menubar"/);assert.match(tag(html,'content'),/role="menu"/);
    assert.match(tag(html,'content'),/rounded-none/);assert.match(tag(html,'trigger'),/aria-haspopup="menu"/);
    assert.equal((html.match(/role="menuitem"/g)??[]).length,2,'trigger and action only, never icon-slot menuitems');
    assert.equal((html.match(/data-radix-collection-item=""/g)??[]).length,8,'one collection item per actual native action/choice');
    const actual=ids.map(id=>[attr(tag(html,id),'role'),attr(tag(html,id),'aria-checked'),attr(tag(html,id),'data-state'),attr(tag(html,id),'aria-disabled')??null]);
    assert.deepEqual(actual,[
      ['menuitemcheckbox','false','unchecked',null],['menuitemcheckbox','true','checked',null],
      ['menuitemcheckbox','mixed','indeterminate',null],['menuitemcheckbox','true','checked','true'],
      ['menuitemradio','true','checked',null],['menuitemradio','false','unchecked',null]
    ]);
    for(const id of ids){
      const section=row(html,id);
      assert.match(section,/data-border-menu-indicator-slot="" aria-hidden="true"[^>]*pointer-events-none/);
      assert.doesNotMatch(section,/role="menuitem"/,'no nested keyboard/action target');
      assert.equal((section.match(/data-radix-collection-item=""/g)??[]).length,1);
      if(id==='unchecked'||id==='radio-b'){
        assert.doesNotMatch(section,/data-border-menu-indicator=""|<svg/,'unchecked native row has no mounted mark');
      }else{
        const indicator=section.match(/<span[^>]*data-border-menu-indicator=""[^>]*>/)?.[0];assert.ok(indicator);
        assert.equal(attr(indicator,'data-state'),id==='mixed'?'indeterminate':'checked');
        if(id==='radio-a'){
          const dot=section.match(/<svg[^>]*data-border-menu-radio=""[^>]*>/)?.[0];assert.ok(dot);
          assert.ok(classes(dot).includes('fill-current'));
        }
        else{
          assert.match(section,/data-border-menu-check=""/);assert.match(section,/data-border-menu-mixed=""/);
          assert.ok(classes(indicator).some(x=>x.includes('data-state=indeterminate')));
        }
        assert.match(section,/focusable="false"/);
      }
    }
  }
});
test('Border native mixed/check glyphs are mutually visible by actual native state, and quiet focus has real forced role',async()=>{
  const html=await render(fixture(Public,true)),mixed=row(html,'mixed');
  const mark=mixed.match(/<span[^>]*data-border-menu-indicator=""[^>]*>/)?.[0];assert.ok(mark);
  const check=mixed.match(/<svg[^>]*data-border-menu-check=""[^>]*>/)?.[0],dash=mixed.match(/<svg[^>]*data-border-menu-mixed=""[^>]*>/)?.[0];
  assert.ok(check&&dash);assert.ok(classes(check).includes('hidden')&&classes(dash).includes('hidden'));
  const css=(await compile('@theme { --color-accent:#00d9ff; --color-accent-foreground:#0a0e14; } @tailwind utilities;')).build(
    [...new Set([...classes(mark),...classes(check),...classes(dash),...classes(tag(html,'unchecked'))])]);
  assert.match(css,/&\[data-state=checked\]>\[data-border-menu-check\]\s*\{\s*display:\s*block/);
  assert.match(css,/&\[data-state=indeterminate\]>\[data-border-menu-mixed\]\s*\{\s*display:\s*block/);
  assert.match(css,/\.hidden\s*\{\s*display:\s*none/);
  assert.match(css,/outline:\s*2px solid var\(--color-accent-foreground\)/);
  assert.match(css,/outline-offset:\s*-2px/);
  assert.match(css,/forced-colors: active[\s\S]*outline-color:\s*Highlight/);
});
test('Border native caller Slot/raw checkbox and radio hosts remain one original native item without generated marks',async()=>{
  const own=(C:typeof Native|typeof Public,versioned:boolean)=><C.Menubar value="file" {...(versioned?{version:'border'}:{})}>
    <C.MenubarMenu value="file"><C.MenubarTrigger>File</C.MenubarTrigger><C.MenubarContent forceMount>
      <C.MenubarCheckboxItem asChild checked><button data-probe="slot-check" className="caller-slot" style={{border:'3px solid red'}}>Caller</button></C.MenubarCheckboxItem>
      <C.MenubarCheckboxItem checked={false} data-probe="raw-check" dangerouslySetInnerHTML={{__html:'<i>Raw check</i>'}} />
      <C.MenubarRadioGroup value="a"><C.MenubarRadioItem asChild value="a"><section data-probe="slot-radio">Own radio</section></C.MenubarRadioItem>
        <C.MenubarRadioItem value="b" data-probe="raw-radio" dangerouslySetInnerHTML={{__html:'<b>Raw radio</b>'}} /></C.MenubarRadioGroup>
    </C.MenubarContent></C.MenubarMenu>
  </C.Menubar>;
  for(const html of [renderToStaticMarkup(own(Native,false)),await render(own(Public,true))]){
    assert.match(tag(html,'slot-check'),/^<button /);assert.match(tag(html,'slot-check'),/caller-slot/);
    assert.match(tag(html,'slot-check'),/border:3px solid red/);assert.match(tag(html,'slot-radio'),/^<section /);
    assert.match(html,/<i>Raw check<\/i>/);assert.match(html,/<b>Raw radio<\/b>/);
    assert.deepEqual(['slot-check','raw-check','slot-radio','raw-radio'].map(id=>attr(tag(html,id),'aria-checked')),['true','false','true','false']);
    assert.doesNotMatch(html,/data-border-menu-indicator|data-border-menu-check|data-border-menu-mixed|data-border-menu-radio/);
  }
});
test('Border ordinary caller paint is preserved and semantics still use real native indicator',async()=>{
  const html=await render(<Public.Menubar version="border" value="file"><Public.MenubarMenu value="file">
    <Public.MenubarTrigger>File</Public.MenubarTrigger><Public.MenubarContent forceMount>
      <Public.MenubarCheckboxItem checked data-probe="caller" className="caller-choice focus:outline-none" style={{color:'rebeccapurple'}}>Own</Public.MenubarCheckboxItem>
    </Public.MenubarContent>
  </Public.MenubarMenu></Public.Menubar>);
  const caller=tag(html,'caller');assert.match(caller,/caller-choice/);assert.match(caller,/color:rebeccapurple/);
  assert.ok(classes(caller).includes('focus:outline-none'));assert.doesNotMatch(caller,/forced-colors/);
  assert.match(html,/data-border-menu-indicator=""/);
  assert.equal((html.match(/role="menuitem"/g)??[]).length,1);
});
