import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToPipeableStream } from 'react-dom/server';
import type { ReactElement } from 'react';
import { RadioGroup, RadioGroupItem } from '../../../src/ui/index';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VERSIONS, type Version } from '../../../src/ui/types/common';

function renderLazy(element: ReactElement) {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'public RadioGroup SSR timed out');
}

function attribute(tag: string, name: string) {
  return tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
}

const values = ['a', 'b', 'disabled'] as const;
type Choice = typeof values[number];

function group(version: Version, asChild: boolean, groupDisabled: boolean) {
  const prefix = version + (asChild ? '-caller' : '-ordinary') + (groupDisabled ? '-group-disabled' : '');
  return <form>
    <RadioGroup id={prefix} version={version} name={prefix} required disabled={groupDisabled}
      defaultValue="a" aria-label={'Choose '+prefix}>
      {values.map((value, index) => {
        const Item = index % 2 === 0 ? RadioGroup.Item : RadioGroupItem;
        const id = prefix+'-'+value;
        const props = {value,disabled:value==='disabled',className:'radio-slot-caller-class',style:{marginLeft:3}};
        return <div key={value}>
          <label htmlFor={id}>{'Label '+value}</label>
          {asChild
            ? <Item {...props} asChild>
                <button id={id} type="button" data-radio-caller={value}>
                  <span data-radio-decoration={value} aria-hidden="true">+</span>
                  <span>{'Own '+value}</span>
                </button>
              </Item>
            : <Item {...props} id={id} />}
        </div>;
      })}
    </RadioGroup>
  </form>;
}

function assertGroup(html: string, prefix: string, asChild: boolean, groupDisabled: boolean) {
  const root = Array.from(html.matchAll(/<div\b[^>]*>/g),match=>match[0])
    .find(tag=>attribute(tag,'id')===prefix);
  assert.ok(root,prefix+': actual native group');
  assert.equal(attribute(root,'role'),'radiogroup',prefix);
  assert.equal(attribute(root,'aria-label'),'Choose '+prefix,prefix);
  assert.equal(attribute(root,'aria-required'),'true',prefix);
  const buttons = Array.from(html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g),match=>match[0]);
  const radios = Array.from(html.matchAll(/<input\b[^>]*>/g),match=>match[0]);
  assert.equal(buttons.length,values.length,prefix+': one native button per radio');
  assert.equal(radios.length,values.length,prefix+': one native form radio per option');
  for (const value of values) {
    const id=prefix+'-'+value;
    const disabled=groupDisabled||value==='disabled', checked=value==='a';
    const markup=buttons.find(markup=>attribute(markup.match(/^<button\b[^>]*>/)![0],'id')===id);
    assert.ok(markup,id+': caller host missing');
    const tag=markup.match(/^<button\b[^>]*>/)![0];
    for (const [name,expected] of Object.entries({
      type:'button',role:'radio',value,'aria-checked':String(checked),
      'data-state':checked?'checked':'unchecked',disabled:disabled?'':undefined,
      'data-disabled':disabled?'':undefined,
    })) assert.equal(attribute(tag,name),expected,id+': '+name);
    assert.match(attribute(tag,'class')??'',/\bradio-slot-caller-class\b/,id);
    assert.match(attribute(tag,'style')??'',/margin-left:3px/,id);
    assert.match(html,new RegExp('<label for="'+id+'">'),id+': native label association');
    if(asChild) {
      assert.equal(attribute(tag,'data-radio-caller'),value,id+': same caller button');
      assert.equal((markup.match(/data-radio-decoration=/g)??[]).length,1,id+': own decoration exactly once');
      assert.match(markup,new RegExp('Own '+value),id);
      assert.doesNotMatch(markup,/<span data-state=|lucide-circle/,id+': must not replace caller children with family indicator');
    } else {
      assert.equal(attribute(tag,'data-radio-caller'),undefined,id);
      assert.equal((markup.match(/<span data-state="checked"/g)??[]).length,checked?1:0,id+': native family indicator only when selected');
    }
    const native = radios.filter(input=>attribute(input,'value')===value);
    assert.equal(native.length,1,id+': unique native form input');
    for(const [name,expected] of Object.entries({
      type:'radio',name:prefix,'aria-hidden':'true',required:'',
      disabled:disabled?'':undefined,checked:checked?'':undefined,tabindex:'-1',
    })) assert.equal(attribute(native[0],name),expected,id+': hidden native '+name);
  }
}

test('public RadioGroup ordinary controls keep native radio semantics and family indicators in all 21 families', async()=>{
  assert.equal(RadioGroupItem,RadioGroup.Item,'named and compound item must be the same public component');
  for(const version of VERSIONS) for(const disabled of [false,true]){
    const html=await renderLazy(group(version,false,disabled));
    assertGroup(html,version+'-ordinary'+(disabled?'-group-disabled':''),false,disabled);
  }
});

test('public named and compound RadioGroup asChild preserve the caller button in all 21 families', async()=>{
  for(const version of VERSIONS) for(const disabled of [false,true]){
    const html=await renderLazy(group(version,true,disabled));
    assertGroup(html,version+'-caller'+(disabled?'-group-disabled':''),true,disabled);
  }
});
