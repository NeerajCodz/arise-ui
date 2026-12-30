import assert from 'node:assert/strict';

function nativeInputSnapshot() {
  const form = document.getElementById('native-input-form');
  if (!(form instanceof HTMLFormElement)) return null;
  const fields = {};
  for (const name of ['email','number','password','text','disabled','associated']) {
    const input = document.getElementById('native-input-' + name);
    if (!(input instanceof HTMLInputElement)) return null;
    const {valid,typeMismatch,rangeOverflow,valueMissing} = input.validity;
    fields[name] = {
      type: input.type, rawType: input.getAttribute('type'), htmlType: input.getAttribute('htmltype'),
      ref: input.dataset.nativeInputRef ?? null, associated: input.form === form,
      outside: !form.contains(input), required: input.required, disabled: input.disabled,
      willValidate: input.willValidate, value: input.value, defaultValue: input.defaultValue,
      inputMode: input.inputMode, valid, typeMismatch, rangeOverflow, valueMissing,
      visual: input.dataset.type ?? null, valueAsNumber: Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null,
    };
  }
  return { fields, valid: form.matches(':valid'), data: Object.fromEntries(new FormData(form).entries()) };
}

function assertNativeHosts(state) {
  assert.ok(state, 'actual native Input form did not mount');
  for (const [field, type] of Object.entries({
    email:'email',number:'number',password:'password',text:'text',disabled:'email',associated:'text',
  })) {
    const host = state.fields[field];
    assert.deepEqual(
      [host.type,host.rawType,host.htmlType,host.ref,host.associated,host.required,host.disabled,host.willValidate,host.outside],
      [type,type,null,'INPUT',true,true,field==='disabled',field!=='disabled',field==='associated'],
      'native host or form/ref semantics changed: ' + field,
    );
  }
  assert.equal(state.fields.email.inputMode,'email');
  assert.equal(state.fields.email.visual,'outline');
  assert.equal(state.fields.number.visual,'outline');
  assert.equal(Object.hasOwn(state.data,'disabled'),false,'disabled input submitted data');
}

function assertInitialInvalid(state) {
  assertNativeHosts(state);
  assert.equal(state.valid,false);
  assert.equal(state.fields.email.typeMismatch,true);
  assert.equal(state.fields.number.rangeOverflow,true);
  assert.equal(state.fields.number.valueAsNumber,12);
  assert.equal(state.fields.text.valueMissing,true);
  assert.deepEqual(state.data,{email:'sample',quantity:'12',password:'demo',text:'',associated:'outside'});
}

export async function assertNativeInputForm({evaluate,send,key,click,poll,health,text,waitText}) {
  const read = () => evaluate('(' + nativeInputSnapshot.toString() + ')()');
  const initial = await poll('six actual native typed Input hosts and callback refs',async()=>{
    const state = await read();
    return state && Object.values(state.fields).every(field => field.ref === 'INPUT') && state;
  },health);
  assertInitialInvalid(initial);
  await click('#native-input-submit');
  assert.equal(await text('native-input-submits'),'0','native invalid form was submitted');

  await click('#native-input-email'); await key('End','End',35);
  await send('Input.insertText',{text:'@example.test'});
  await click('#native-input-number');
  // Drive the real number increment/decrement behavior, not a synthetic type
  // assignment or a manufactured change event. Stepping clears the overflow.
  for (let step=0;step<4;step++) await key('ArrowDown','ArrowDown',40);
  await click('#native-input-password'); await key('End','End',35);
  await send('Input.insertText',{text:'x'});
  await click('#native-input-text'); await send('Input.insertText',{text:'ready'});

  const edited = await read();
  assertNativeHosts(edited);
  assert.equal(edited.valid,true,'edited form still fails native validation');
  const quantity = edited.fields.number.valueAsNumber;
  assert.ok(Number.isInteger(quantity) && quantity >= 1 && quantity <= 9,'number did not obey native stepping bounds');
  assert.deepEqual(edited.data,{
    email:'sample@example.test',quantity:String(quantity),password:'demox',text:'ready',associated:'outside',
  },'actual native edited form values');
  await click('#native-input-submit'); await waitText('native-input-submits','1');
  await click('#native-input-reset'); await waitText('native-input-resets','1');
  assertInitialInvalid(await read());
  assert.equal(await text('native-input-submits'),'1');
}
