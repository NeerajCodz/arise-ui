import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToPipeableStream } from 'react-dom/server';
import type { ReactElement } from 'react';
import { Select } from '../../../src/ui/index';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VERSIONS, type Version } from '../../../src/ui/types/common';

function renderLazy(element: ReactElement) {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'public Select trigger SSR timed out');
}

function attribute(tag: string, name: string) {
  return tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
}

function trigger(html: string, id: string) {
  const matches=Array.from(html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g),match=>match[0])
    .filter(markup=>attribute(markup.match(/^<button\b[^>]*>/)![0],'id')===id);
  assert.equal(matches.length,1,id+': expected one actual native caller/trigger BUTTON');
  return {markup:matches[0],tag:matches[0].match(/^<button\b[^>]*>/)![0]};
}

function control(version: Version, asChild: boolean, disabled: boolean) {
  const id=version+'-'+(asChild?'caller':'ordinary')+(disabled?'-disabled':'');
  const label='Choose '+id;
  return <form>
    <label htmlFor={id}>{label}</label>
    <Select version={version} name="choice" required disabled={disabled}>
      {asChild
        ? <Select.Trigger asChild aria-label={label} className="caller-select-trigger">
            <button id={id} type="button" data-caller-trigger="true">
              <span>Caller choice</span><span aria-hidden="true" data-caller-decoration="true">+</span>
            </button>
          </Select.Trigger>
        : <Select.Trigger id={id} aria-label={label} className="caller-select-trigger">
            <span>Ordinary choice</span>
          </Select.Trigger>}
    </Select>
  </form>;
}

test('public ordinary Select triggers keep one native combobox and their family chevron', async()=>{
  for(const version of VERSIONS){
    for(const disabled of [false,true]){
      const id=version+'-ordinary'+(disabled?'-disabled':'');
      const html=await renderLazy(control(version,false,disabled));
      const {markup,tag}=trigger(html,id);
      assert.equal(attribute(tag,'type'),'button',id);
      assert.equal(attribute(tag,'role'),'combobox',id);
      assert.equal(attribute(tag,'aria-label'),'Choose '+id,id);
      assert.equal(attribute(tag,'aria-expanded'),'false',id);
      assert.equal(attribute(tag,'aria-required'),'true',id);
      assert.equal(attribute(tag,'disabled'),disabled?'':undefined,id);
      assert.match(attribute(tag,'class')??'',/\bcaller-select-trigger\b/,id);
      assert.equal((markup.match(/lucide-chevron-down/g)??[]).length,1,id+' ordinary family chevron');
      assert.match(markup,/Ordinary choice/,id);
    }
  }
});

test('public Select asChild keeps the caller-owned native combobox in every family', async()=>{
  for(const version of VERSIONS){
    for(const disabled of [false,true]){
      const id=version+'-caller'+(disabled?'-disabled':'');
      const html=await renderLazy(control(version,true,disabled));
      const {markup,tag}=trigger(html,id);
      assert.equal(attribute(tag,'data-caller-trigger'),'true',id);
      assert.equal(attribute(tag,'type'),'button',id);
      assert.equal(attribute(tag,'role'),'combobox',id);
      assert.equal(attribute(tag,'aria-label'),'Choose '+id,id);
      assert.equal(attribute(tag,'aria-expanded'),'false',id);
      assert.equal(attribute(tag,'aria-required'),'true',id);
      assert.equal(attribute(tag,'disabled'),disabled?'':undefined,id);
      assert.match(attribute(tag,'class')??'',/\bcaller-select-trigger\b/,id);
      assert.match(html,new RegExp('<label for="'+id+'">'),id+' label association');
      assert.match(markup,/Caller choice/,id);
      assert.equal((markup.match(/data-caller-decoration="true"/g)??[]).length,1,id+' caller decoration');
      assert.doesNotMatch(markup,/lucide-chevron-down/,id+' must not append an extra Slot child');
    }
  }
});
