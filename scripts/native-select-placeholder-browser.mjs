import assert from 'node:assert/strict';

function nativePlaceholderSnapshot() {
  const form = document.getElementById('native-placeholder-form');
  if (!(form instanceof HTMLFormElement)) return null;
  const selects = {};
  for (const name of ['required','zero','empty','controlled','multi','multi-default','none']) {
    const host = document.getElementById('native-placeholder-' + name);
    if (!(host instanceof HTMLSelectElement)) return null;
    const first = host.options[0];
    selects[name] = {
      tag:host.tagName, type:host.type, ref:host.dataset.nativePlaceholderRef ?? null,
      value:host.value, selected:[...host.selectedOptions].map(option=>option.value),
      first:{value:first.value,disabled:first.disabled,selected:first.selected,defaultSelected:first.defaultSelected},
      required:host.required, missing:host.validity.valueMissing, willValidate:host.willValidate,
      associated:host.form===form, labelled:host.labels?.length===1 && host.labels[0].htmlFor===host.id,
      focused:document.activeElement===host,
    };
  }
  return {selects, valid:form.matches(':valid'), data:Object.fromEntries(new FormData(form).entries())};
}

function assertStableChoices(state) {
  assert.ok(state, 'mounted public NativeSelect fixture missing');
  for (const [name, host] of Object.entries(state.selects)) {
    assert.deepEqual([host.tag,host.ref,host.labelled,host.associated],
      ['SELECT','SELECT',true,name==='required'], name + ': native control, ref, label, or form changed');
    assert.equal(host.type, name.startsWith('multi') ? 'select-multiple' : 'select-one', name);
  }
  const {zero, empty, controlled, multi, 'multi-default':multiDefault, none} = state.selects;
  assert.deepEqual(zero.selected,['0'],'explicit numeric zero');
  assert.deepEqual(empty.selected,[''],'explicit controlled empty');
  assert.deepEqual(controlled.selected,['b'],'explicit controlled choice');
  assert.deepEqual(multi.selected,[],'untouched multiple select must not be initialized to the disabled placeholder');
  assert.deepEqual(multiDefault.selected,['b'],'explicit multiple default');
  assert.deepEqual(none.selected,['0'],'native first enabled option remains selected without a placeholder');
}

function assertUntouchedRequired(state) {
  assertStableChoices(state);
  const control=state.selects.required;
  assert.deepEqual([control.required,control.willValidate,control.missing,state.valid,control.value,control.selected],
    [true,true,true,false,'',['']], 'required dropdown must start and reset with no real choice');
  assert.deepEqual(control.first,{value:'',disabled:true,selected:true,defaultSelected:true});
  assert.deepEqual(state.data,{},'disabled placeholder must not serialize as a real form choice');
}

export async function assertNativeSelectPlaceholder({evaluate,key,click,poll,health,text,waitText}) {
  const read = () => evaluate('(' + nativePlaceholderSnapshot.toString() + ')()');
  const initial = await poll('real native select controls and callback refs',async()=>{
    const state = await read();
    return state && Object.values(state.selects).every(host=>host.ref==='SELECT') && state;
  },health);
  assertUntouchedRequired(initial);
  await click('#native-placeholder-submit');
  assert.equal(await text('native-placeholder-submits'),'0','native required select submitted before a user choice');

  await click('#native-placeholder-focus-origin');
  await key('Tab','Tab',9);
  assert.equal((await read()).selects.required.focused,true,'real Tab did not focus the native Select');
  await key('ArrowDown','ArrowDown',40);
  await waitText('native-placeholder-changes','1');
  assert.equal(await text('native-placeholder-trusted'),'true','selection must come from a real keyboard event');
  const chosen=await read();
  assertStableChoices(chosen);
  assert.deepEqual([chosen.selects.required.value,chosen.selects.required.missing,chosen.valid],['0',false,true]);
  assert.deepEqual(chosen.data,{facility:'0'},'only a genuine selected value should serialize');
  assert.equal(chosen.selects.required.first.defaultSelected,true,'uncontrolled re-render changed the reset default');
  await click('#native-placeholder-submit');
  await waitText('native-placeholder-submits','1');
  await click('#native-placeholder-reset');
  await waitText('native-placeholder-resets','1');
  assertUntouchedRequired(await read());
  assert.equal(await text('native-placeholder-changes'),'1','native reset is not a new user selection');
}
