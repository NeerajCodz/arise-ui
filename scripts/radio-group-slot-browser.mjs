import assert from 'node:assert/strict';

function radioSnapshot() {
  const form=document.getElementById('radio-slot-form');
  const group=document.getElementById('radio-slot-group');
  if(!(form instanceof HTMLFormElement)||!(group instanceof HTMLDivElement))return null;
  const choices={};
  for(const [suffix,value] of [['a','alpha'],['blocked','blocked'],['b','beta']]){
    const host=document.getElementById('radio-slot-'+suffix);
    if(!(host instanceof HTMLButtonElement))return null;
    const native=[...form.querySelectorAll('input[type=radio]')].filter(input=>input.value===value);
    if(native.length!==1)return null;
    const input=native[0];
    choices[value]={
      tag:host.tagName,type:host.type,value:host.value,role:host.getAttribute('role'),
      checked:host.getAttribute('aria-checked'),state:host.dataset.state,disabled:host.disabled,
      itemRef:host.dataset.radioItemRef,callerRef:host.dataset.radioCallerRef,caller:host.dataset.radioCaller,
      decoration:host.querySelectorAll('[data-radio-decoration]').length,ordinaryIndicator:host.querySelector('span[data-state]')!==null,
      labelled:host.labels?.length===1&&host.labels[0].htmlFor===host.id,registered:host.hasAttribute('data-radix-collection-item'),
      group:host.closest('[role=radiogroup]')===group,form:host.form===form,focused:document.activeElement===host,
      native:{tag:input.tagName,type:input.type,name:input.name,checked:input.checked,disabled:input.disabled,
        required:input.required,associated:input.form===form,hidden:input.getAttribute('aria-hidden')==='true'},
    };
  }
  return {group:{role:group.getAttribute('role'),tag:group.tagName,ref:group.dataset.radioGroupRef,
    required:group.getAttribute('aria-required'),label:group.getAttribute('aria-label'),orientation:group.getAttribute('aria-orientation')},
    choices,valid:form.matches(':valid'),data:Object.fromEntries(new FormData(form).entries()),
    focus:document.activeElement?.id,changes:JSON.parse(document.getElementById('radio-slot-changes').textContent),
    keys:JSON.parse(document.getElementById('radio-slot-keys').textContent)};
}

function assertState(state,selected,changes,focus) {
  assert.ok(state,'actual caller-owned RadioGroup native controls missing');
  assert.deepEqual(state.group,{role:'radiogroup',tag:'DIV',ref:'DIV',required:'true',label:'Choose signal',orientation:'vertical'});
  for(const [value,host] of Object.entries(state.choices)){
    const disabled=value==='blocked',checked=value===selected;
    assert.deepEqual([host.tag,host.type,host.value,host.role,host.checked,host.state,host.disabled],
      ['BUTTON','button',value,'radio',String(checked),checked?'checked':'unchecked',disabled],value);
    assert.deepEqual([host.itemRef,host.callerRef,host.caller,host.decoration,host.ordinaryIndicator,host.labelled,host.registered,host.group,host.form],
      ['BUTTON','BUTTON',value,1,false,true,true,true,true],value+': caller host/refs/content/label');
    assert.deepEqual(host.native,{tag:'INPUT',type:'radio',name:'signal',checked,disabled,required:true,associated:true,hidden:true},value+': native form radio');
  }
  assert.equal(state.valid,selected!==null,'native required form validity');
  assert.deepEqual(state.data,selected===null?{}:{signal:selected},'actual native FormData');
  assert.deepEqual(state.changes,changes,'actual RadioGroup change sequence');
  if(focus!==undefined)assert.equal(state.focus,focus,'native roving focus');
  return true;
}

export async function assertRadioGroupSlot({evaluate,send,key,click,poll,health,text,waitText}) {
  const read=()=>evaluate('('+radioSnapshot.toString()+')()');
  const check=(label,selected,changes,focus)=>poll('actual RadioGroup caller '+label,
    async()=>assertState(await read(),selected,changes,focus),health);
  await check('initial native hosts and both refs',null,[]);
  await click('#radio-slot-submit');
  assert.equal(await text('radio-slot-submits'),'0','required RadioGroup must not submit without a choice');

  await click('#radio-slot-label-a');
  await waitText('radio-slot-label-trusted','true');
  await check('label selects native caller', 'alpha',['alpha']);
  await click('#radio-slot-label-blocked');
  await check('disabled label cannot select', 'alpha',['alpha']);

  await click('#radio-slot-before');await key('Tab','Tab',9);
  await check('real Tab enters selected caller', 'alpha',['alpha'],'radio-slot-a');
  // Radix moves focus on the next task and auto-selects while the arrow is
  // held. Keep the trusted key depressed until that selection is observed.
  const arrow={key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40,nativeVirtualKeyCode:40};
  await send('Input.dispatchKeyEvent',{type:'keyDown',...arrow});
  try {
    await check('ArrowDown skips disabled and selects Beta','beta',['alpha','beta'],'radio-slot-b');
  } finally {
    await send('Input.dispatchKeyEvent',{type:'keyUp',...arrow});
  }
  const moved=await read();
  assert.ok(moved.keys.some(event=>event.key==='ArrowDown'&&event.id==='radio-slot-a'&&event.trusted),
    'roving selection must originate from a real trusted keyboard event');
  await key('Tab','Tab',9);
  await check('Tab leaves single roving stop','beta',['alpha','beta'],'radio-slot-submit');
  await click('#radio-slot-submit');await waitText('radio-slot-submits','1');
  await waitText('radio-slot-submitted','beta');
  await check('submitted native value','beta',['alpha','beta']);
  assert.equal(await text('radio-value'),'second','existing ordinary RadioGroup canary must stay selected');
}
