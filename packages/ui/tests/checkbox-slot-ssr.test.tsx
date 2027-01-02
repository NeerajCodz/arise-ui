import './data-panel-checkbox-ssr.test.tsx';
import './holo-frame-checkbox-ssr.test.tsx';
import './ghost-checkbox-ssr.test.tsx';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToPipeableStream } from 'react-dom/server';
import type { ReactElement } from 'react';
import { Checkbox } from '../../../src/ui/index';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VERSIONS, type Version } from '../../../src/ui/types/common';

const values = [false,true,'indeterminate'] as const;

function renderLazy(element: ReactElement) {
  return renderPipeableToString(element,renderToPipeableStream,15_000,'public Checkbox SSR timed out');
}

function controls(version:Version,asChild:boolean){
  return <form>{values.flatMap(checked=>[false,true].map(disabled=>{
    const id=version+'-'+checked+'-'+disabled;
    const props={version,defaultChecked:checked,disabled,name:id,value:'yes',required:true,
      className:'checkbox-caller-style',style:{marginLeft:3}};
    return <div key={id}><label htmlFor={id}>Choose {id}</label>
      {asChild?<Checkbox {...props} asChild>
        <button id={id} type="button" data-own-host={id} style={{marginLeft:7}}><span data-own-mark={id}>Own marker</span></button>
      </Checkbox>:<Checkbox {...props} id={id}/>}
    </div>;
  }))}</form>;
}

function attribute(tag:string,name:string){
  return tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
}

function assertControls(html:string,version:Version,asChild:boolean){
  const buttons=Array.from(html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g),m=>m[0]);
  const inputs=Array.from(html.matchAll(/<input\b[^>]*>/g),m=>m[0]);
  assert.equal(buttons.length,values.length*2,version+': one real native BUTTON per Checkbox');
  assert.equal(inputs.length,values.length*2,version+': one native hidden form input per Checkbox');
  for(const checked of values) for(const disabled of [false,true]){
    const id=version+'-'+checked+'-'+disabled;
    const markup=buttons.find(markup=>attribute(markup.match(/^<button\b[^>]*>/)![0],'id')===id);
    assert.ok(markup,id+': actual labelled host');
    const tag=markup.match(/^<button\b[^>]*>/)![0];
    const state=checked==='indeterminate'?'indeterminate':checked?'checked':'unchecked';
    for(const [name,expected] of Object.entries({
      type:'button',role:'checkbox',value:'yes','aria-checked':checked==='indeterminate'?'mixed':String(checked),
      'aria-required':'true','data-state':state,disabled:disabled?'':undefined,'data-disabled':disabled?'':undefined,
    }))assert.equal(attribute(tag,name),expected,id+': '+name);
    assert.match(attribute(tag,'class')??'',/\bcheckbox-caller-style\b/,id);
    assert.match(html,new RegExp('<label for="'+id+'">'),id+': native label association');
    if(asChild){
      assert.equal(attribute(tag,'data-own-host'),id,id+': exact caller button');
      assert.match(attribute(tag,'style')??'',/margin-left:7px/,id+': caller native inline style');
      assert.equal((markup.match(/data-own-mark=/g)??[]).length,1,id+': caller-owned content exactly once');
      assert.match(markup,/Own marker/,id);
      assert.doesNotMatch(markup,/<span data-state=|lucide-check/,id+': no injected family indicator');
    }else{
      assert.equal(attribute(tag,'data-own-host'),undefined,id);
      assert.equal((markup.match(/<span data-state=/g)??[]).length,checked===false?0:1,id+': existing ordinary family indicator');
    }
    const native=inputs.filter(input=>attribute(input,'name')===id);
    assert.equal(native.length,1,id+': unique native form input');
    for(const [name,expected] of Object.entries({
      type:'checkbox','aria-hidden':'true',required:'',value:'yes',tabindex:'-1',
      disabled:disabled?'':undefined,checked:checked===true?'':undefined,
    }))assert.equal(attribute(native[0],name),expected,id+': native '+name);
  }
}

test('ordinary public Checkbox retains native checked, unchecked, mixed and disabled controls in all 21 families',async()=>{
  for(const version of VERSIONS){
    const html=await renderLazy(controls(version,false));
    assertControls(html,version,false);
  }
});

test('public Checkbox asChild preserves checked, unchecked, mixed and disabled caller buttons in all 21 families',async()=>{
  for(const version of VERSIONS)assertControls(await renderLazy(controls(version,true)),version,true);
});
