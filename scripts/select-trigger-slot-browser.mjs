import assert from 'node:assert/strict';

function callerSnapshot() {
  const form=document.getElementById('select-slot-form');
  if(!(form instanceof HTMLFormElement))return null;
  const choices={};
  for(const name of ['base','direct','disabled']){
    const host=document.getElementById('select-slot-trigger-'+name);
    if(!(host instanceof HTMLButtonElement))return null;
    const listId=host.getAttribute('aria-controls'),list=listId&&document.getElementById(listId);
    const options=list&&list.getAttribute('data-state')==='open'
      ? [...list.querySelectorAll('[role=option]')].map(option=>({
          label:option.textContent.trim(),focused:document.activeElement===option,
          selected:option.getAttribute('aria-selected')==='true',
        })) : [];
    choices[name]={
      tag:host.tagName,type:host.type,role:host.getAttribute('role'),popup:host.getAttribute('aria-haspopup'),
      controls:listId,linked:list?{id:list.id,role:list.getAttribute('role'),state:list.getAttribute('data-state')}:null,
      expanded:host.getAttribute('aria-expanded'),required:host.getAttribute('aria-required'),
      ariaLabel:host.getAttribute('aria-label'),disabled:host.disabled,associated:host.form===form,
      labelled:host.labels?.length===1&&host.labels[0].htmlFor===host.id,focused:document.activeElement===host,
      caller:host.dataset.selectSlotCaller,triggerRef:host.dataset.selectSlotTriggerRef??null,callerRef:host.dataset.selectSlotCallerRef??null,
      decoration:host.querySelectorAll('[data-select-slot-decoration]').length,chevrons:host.querySelectorAll('.lucide-chevron-down').length,
      callerClass:host.classList.contains('caller-select-trigger'),label:document.getElementById('select-slot-label-'+name)?.textContent?.trim(),
      listOpen:options.length>0,options,
    };
  }
  return {choices,data:Object.fromEntries(new FormData(form).entries()),active:document.activeElement?.id};
}

export function assertSelectTriggerPopup(host,name,open=false) {
  assert.equal(host.role,'combobox',name+': native trigger must expose the combobox role');
  // A combobox with a listbox popup has an implicit aria-haspopup=listbox.
  assert.ok(host.popup===null||host.popup==='listbox',name+': combobox popup type must be implicit or listbox');
  assert.match(host.controls??'',/^\S+$/,name+': combobox must name one popup ID in aria-controls');
  if(open){
    assert.deepEqual([host.expanded,host.linked],['true',{id:host.controls,role:'listbox',state:'open'}],
      name+': keyboard-open combobox must own its linked open listbox');
  }
}

function assertHosts(state) {
  assert.ok(state,'mounted caller-owned Select fixture missing');
  for(const [name,host] of Object.entries(state.choices)){
    assertSelectTriggerPopup(host,name);
    assert.deepEqual([
      host.tag,host.type,host.required,host.ariaLabel,host.disabled,host.associated,host.labelled,
      host.caller,host.triggerRef,host.callerRef,host.decoration,host.chevrons,host.callerClass,
    ],[
      'BUTTON','button','true','Choose '+name,name==='disabled',true,true,
      name,'BUTTON','BUTTON',1,0,true,
    ],name+': caller-native host, ref, label or disabled semantics changed');
  }
  assert.equal(Object.hasOwn(state.data,'slot-disabled'),false,'disabled Select submitted data');
}

export async function assertSelectTriggerSlots({evaluate,key,click,poll,health,text,waitText}) {
  const read=()=>evaluate('('+callerSnapshot.toString()+')()');
  const initial=await poll('three real caller-owned Select native buttons',async()=>{
    const state=await read();
    return state&&Object.values(state.choices).every(host=>host.triggerRef==='BUTTON'&&host.callerRef==='BUTTON'&&host.label==='Alpha')&&state;
  },health);
  assertHosts(initial);
  assert.equal(await text('select-slot-submits'),'0');
  for(const name of ['base','direct']){
    await click('#select-slot-origin-'+name);
    await key('Tab','Tab',9);
    assert.equal((await read()).choices[name].focused,true,name+': actual Tab must land on caller button');
    await key('Enter','Enter',13);
    const opened=await poll(name+' actual keyboard-open Select listbox',async()=>{
      const state=await read(), host=state?.choices[name];
      return host?.expanded==='true'&&host.listOpen&&host.options.some(option=>option.label==='Alpha'&&option.focused)&&state;
    },health);
    assertSelectTriggerPopup(opened.choices[name],name,true);
    assert.equal(await text('select-slot-submits'),'0',name+': trigger opening must not submit parent form');
    await key('ArrowDown','ArrowDown',40);
    await poll(name+' actual option focus',async()=>{
      const state=await read();
      return state?.choices[name].options.some(option=>option.label==='Beta'&&option.focused)&&state;
    },health);
    await key('Enter','Enter',13);
    await waitText('select-slot-value-'+name,'b');
    const closed=await poll(name+' actual closed caller focus and label',async()=>{
      const state=await read(),host=state?.choices[name];
      return host?.expanded==='false'&&!host.listOpen&&host.focused&&host.label==='Beta'&&state;
    },health);
    assertHosts(closed);
    assert.equal(closed.data['slot-'+name],'b',name+': selected native form value');
  }

  await click('#select-slot-origin-disabled');
  await key('Tab','Tab',9);
  const skipped=await read();
  assert.equal(skipped.active,'select-slot-after','disabled native Slot must be skipped by Tab');
  assert.equal(skipped.choices.disabled.expanded,'false');
  assert.deepEqual(skipped.data,{'slot-base':'b','slot-direct':'b'});
  assert.equal(await text('select-slot-submits'),'0','keyboard selection accidentally submitted form');
  await click('#select-slot-submit');await waitText('select-slot-submits','1');
  assertHosts(await read());
  assert.equal(await text('select-value'),'beta','independent caller canary changed existing ordinary Select value');
}
