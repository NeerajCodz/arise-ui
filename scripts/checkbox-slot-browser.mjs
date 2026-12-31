import assert from 'node:assert/strict';

function checkboxSnapshot() {
  const form=document.getElementById('checkbox-slot-form');
  if(!(form instanceof HTMLFormElement))return null;
  const fields={};
  for(const [suffix,name,value] of [['required','agreement','accepted'],['disabled','disabled','blocked'],['mixed','mixed','armed']]){
    const host=document.getElementById('checkbox-slot-'+suffix);
    if(!(host instanceof HTMLButtonElement))return null;
    const native=[...form.querySelectorAll('input[type=checkbox]')].filter(input=>input.name===name);
    if(native.length!==1)return null;
    const input=native[0],mark=host.querySelectorAll('[data-checkbox-decoration]');
    fields[name]={
      tag:host.tagName,type:host.type,value:host.value,role:host.getAttribute('role'),
      checked:host.getAttribute('aria-checked'),state:host.dataset.state,disabled:host.disabled,
      required:host.getAttribute('aria-required'),controlRef:host.dataset.checkboxControlRef,
      callerRef:host.dataset.checkboxCallerRef,caller:host.dataset.checkboxCaller,inlineDisplay:host.style.display,
      decoration:mark.length,markHidden:mark[0]?.getAttribute('aria-hidden'),
      ordinaryIndicator:host.querySelector('span[data-state]')!==null,
      labelled:host.labels?.length===1&&host.labels[0].htmlFor===host.id,form:host.form===form,
      native:{tag:input.tagName,type:input.type,name:input.name,value:input.value,checked:input.checked,
        disabled:input.disabled,required:input.required,associated:input.form===form,
        hidden:input.getAttribute('aria-hidden')==='true',missing:input.validity.valueMissing},
    };
  }
  return {fields,valid:form.matches(':valid'),data:Object.fromEntries(new FormData(form).entries()),
    focus:document.activeElement?.id,
    changes:JSON.parse(document.getElementById('checkbox-slot-changes').textContent),
    keys:JSON.parse(document.getElementById('checkbox-slot-keys').textContent)};
}

function assertState(state,agreement,mixed,changes,focus) {
  assert.ok(state,'actual caller-owned Checkbox buttons missing');
  for(const [name,host] of Object.entries(state.fields)){
    const disabled=name==='disabled',required=name==='agreement';
    const checked=disabled?true:required?agreement:mixed;
    const value=required?'accepted':disabled?'blocked':'armed';
    assert.deepEqual([host.tag,host.type,host.value,host.role,host.checked,host.state,host.disabled,host.required],
      ['BUTTON','button',value,'checkbox',checked==='indeterminate'?'mixed':String(checked),
        checked==='indeterminate'?'indeterminate':checked?'checked':'unchecked',disabled,required?'true':null],name);
    assert.deepEqual([host.controlRef,host.callerRef,host.caller,host.inlineDisplay,host.decoration,host.markHidden,host.ordinaryIndicator,host.labelled,host.form],
      ['BUTTON','BUTTON',name,'inline-flex',1,'true',false,true,true],name+': caller native host/refs/decoration/label');
    // A mixed visual checkbox is not a successfully checked HTML form value.
    // Check the actual native boolean, not an invented SSR indeterminate property.
    assert.deepEqual(host.native,{tag:'INPUT',type:'checkbox',name,value,checked:checked===true,disabled,required,
      associated:true,hidden:true,missing:required&&!agreement},name+': native hidden checkbox');
  }
  assert.equal(state.valid,agreement,'native required form validity');
  assert.deepEqual(state.data,{...(agreement?{agreement:'accepted'}:{}),...(mixed===true?{mixed:'armed'}:{})},'actual FormData excludes disabled and mixed/unchecked');
  assert.deepEqual(state.changes,changes,'actual Checkbox change sequence');
  if(focus!==undefined)assert.equal(state.focus,focus,'native keyboard focus');
  return true;
}

export async function assertCheckboxSlot({evaluate,key,click,poll,health,text,waitText}) {
  const read=()=>evaluate('('+checkboxSnapshot.toString()+')()');
  const check=(label,agreement,mixed,changes,focus)=>poll('actual Checkbox caller '+label,
    async()=>assertState(await read(),agreement,mixed,changes,focus),health);
  const initialMixed='indeterminate',first=[{name:'agreement',checked:true}],
    selected=[...first,{name:'mixed',checked:true}];
  await check('initial native hosts, refs, required and mixed',false,initialMixed,[]);
  await click('#checkbox-slot-submit');
  assert.equal(await text('checkbox-slot-submits'),'0','missing required Checkbox must not submit');

  await click('#checkbox-slot-label-required');
  await waitText('checkbox-slot-label-trusted','true');
  await check('trusted native label checks required',true,initialMixed,first);
  await click('#checkbox-slot-label-disabled');
  await check('disabled native label cannot toggle',true,initialMixed,first);
  await click('#checkbox-slot-before');await key('Tab','Tab',9);
  await check('Tab focuses caller button',true,initialMixed,first,'checkbox-slot-required');

  await key('Enter','Enter',13);
  await check('Enter preserves checked choice',true,initialMixed,first,'checkbox-slot-required');
  assert.equal(await text('checkbox-slot-submits'),'0','native Checkbox Enter must not submit');
  await key('Tab','Tab',9);
  await check('Tab skips disabled Checkbox',true,initialMixed,first,'checkbox-slot-mixed');
  await key(' ','Space',32);
  await check('trusted Space resolves mixed to checked',true,true,selected,'checkbox-slot-mixed');
  const keyboard=await read();
  for(const [keyName,id] of [['Enter','checkbox-slot-required'],[' ','checkbox-slot-mixed']]){
    assert.ok(keyboard.keys.some(event=>event.key===keyName&&event.id===id&&event.trusted),
      'native Checkbox event must be trusted: '+keyName);
  }
  await click('#checkbox-slot-submit');await waitText('checkbox-slot-submits','1');
  assert.deepEqual(JSON.parse(await text('checkbox-slot-submitted')),{agreement:'accepted',mixed:'armed'});
  await click('#checkbox-slot-reset');await waitText('checkbox-slot-resets','1');
  // Radix's two individually registered native reset listeners restore the
  // original unchecked and mixed choices. Their relative event order is not
  // part of the public API, so check exactly the two resulting values.
  const reset=await poll('native Checkbox reset event state',async()=>{
    const state=await read();
    if(!state||state.changes.length!==4)return null;
    const after=state.changes.slice(2).sort((a,b)=>a.name.localeCompare(b.name));
    assert.deepEqual(after,[{name:'agreement',checked:false},{name:'mixed',checked:'indeterminate'}]);
    assertState(state,false,initialMixed,state.changes);
    assert.deepEqual(state.changes.slice(0,2),selected);
    return state;
  },health);
  assert.equal(reset.valid,false);
  assert.equal(await text('checkbox-slot-submits'),'1','native reset is not another submit');
}
