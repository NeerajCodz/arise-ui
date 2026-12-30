import assert from 'node:assert/strict';

const medium = '\nline two\nline three\nline four\nline five';
const long = Array.from({length:18},(_,i)=>'\nadditional line '+(i+1)).join('');

function growthSnapshot() {
  const form=document.getElementById('textarea-grow-form');
  if(!(form instanceof HTMLFormElement))return null;
  const fields={};
  for(const key of ['auto','ordinary','controlled','override']){
    const host=document.getElementById('textarea-grow-'+key);
    if(!(host instanceof HTMLTextAreaElement))return null;
    const css=getComputedStyle(host), rect=host.getBoundingClientRect();
    fields[key]={
      tag:host.tagName,ref:host.dataset.nativeGrowRef??null,labelled:host.labels?.length===1 && host.labels[0].htmlFor===host.id,
      value:host.value,rows:host.rows,name:host.name,required:host.required,associated:host.form===form,
      focused:document.activeElement===host,fieldSizing:css.fieldSizing,resize:css.resize,maxHeight:css.maxHeight,
      width:rect.width,height:rect.height,clientHeight:host.clientHeight,scrollHeight:host.scrollHeight,
      clientWidth:host.clientWidth,scrollWidth:host.scrollWidth,overflowY:css.overflowY,
    };
  }
  return {supported:CSS.supports('field-sizing','content'),fields, data:Object.fromEntries(new FormData(form).entries())};
}

function assertHosts(state) {
  assert.equal(state?.supported,true,'actual Chromium must support the native field-sizing witness');
  for(const [key,host] of Object.entries(state.fields)){
    assert.deepEqual([host.tag,host.ref,host.rows,host.labelled,host.associated,host.required],
      ['TEXTAREA','TEXTAREA',2,true,key==='auto',key==='auto'],key+': native host/ref/form/label preserved');
  }
  assert.equal(state.fields.auto.name,'notes');
  for(const key of ['auto','controlled']){
    assert.equal(state.fields[key].fieldSizing,'content',key+': native CSS autoGrow');
    assert.equal(state.fields[key].resize,'vertical',key+': manual resize fallback');
    assert.equal(state.fields[key].maxHeight,'176px',key+': caller height cap');
  }
  assert.deepEqual([state.fields.ordinary.fieldSizing,state.fields.ordinary.resize],['fixed','vertical']);
  assert.deepEqual([state.fields.override.fieldSizing,state.fields.override.resize,state.fields.override.maxHeight],
    ['fixed','horizontal','180px'],'caller inline sizing/resize overrides');
  assert.ok(Math.abs(state.fields.override.height-96)<=1,'caller fixed height retained');
}

function sameWidth(before, after, label) {
  assert.ok(Math.abs(before.width-after.width)<=1,label+': available field width changed');
}

export async function assertTextareaAutoGrow({evaluate,send,key,click,poll,health,text,waitText,settle,viewport}) {
  const read=()=>evaluate('('+growthSnapshot.toString()+')()');
  const before=await poll('four actual textarea callback refs',async()=>{
    const state=await read();
    return state&&Object.values(state.fields).every(host=>host.ref==='TEXTAREA')&&state;
  },health);
  assertHosts(before);
  const initial=before.fields.auto;
  assert.deepEqual(before.data,{notes:'seed'});
  await click('#textarea-grow-auto');await key('End','End',35);
  assert.equal((await read()).fields.auto.focused,true);
  await send('Input.insertText',{text:medium});await settle();
  const grown=await read();
  assertHosts(grown);
  assert.ok(Number(await text('textarea-grow-inputs'))>0 && await text('textarea-grow-trusted')==='true',
    'multiline insertion must be a real trusted native input');
  assert.deepEqual(grown.data,{notes:'seed'+medium});
  sameWidth(initial,grown.fields.auto,'growing textarea');
  assert.ok(grown.fields.auto.height>initial.height+8&&grown.fields.auto.height<176,
    'native multiline insertion did not grow the textarea below the cap');

  await send('Input.insertText',{text:long});await settle();
  const capped=await read();
  assert.deepEqual(capped.data,{notes:'seed'+medium+long});
  sameWidth(initial,capped.fields.auto,'capped textarea');
  assert.ok(capped.fields.auto.height<=177&&capped.fields.auto.height>=grown.fields.auto.height,
    'textarea escaped its explicit maximum height');
  assert.ok(capped.fields.auto.scrollHeight>capped.fields.auto.clientHeight+8
    && ['auto','scroll'].includes(capped.fields.auto.overflowY),'capped content is not vertically scrollable');

  try {
    await viewport(320);await settle();
    const narrow=await read();
    assert.ok(narrow.fields.auto.width<=320&&narrow.fields.auto.height<=177,
      'narrow textarea overflows available width or cap');
    assert.ok(narrow.fields.auto.scrollWidth<=narrow.fields.auto.clientWidth+2,
      'narrow multiline input unexpectedly scrolls horizontally');
  } finally {
    await viewport(1440);
  }
  await click('#textarea-grow-reset');await waitText('textarea-grow-resets','1');await settle();
  const reset=await read();
  assert.deepEqual(reset.data,{notes:'seed'});sameWidth(initial,reset.fields.auto,'native reset');
  assert.ok(Math.abs(reset.fields.auto.height-initial.height)<=1,'native form reset did not shrink uncontrolled textarea');

  await click('#textarea-grow-ordinary');await key('End','End',35);
  await send('Input.insertText',{text:medium+long});await settle();
  const ordinary=await read();
  assert.equal(ordinary.fields.ordinary.value,'seed'+medium+long);
  sameWidth(before.fields.ordinary,ordinary.fields.ordinary,'ordinary textarea');
  assert.ok(Math.abs(ordinary.fields.ordinary.height-before.fields.ordinary.height)<=1
    && ordinary.fields.ordinary.scrollHeight>ordinary.fields.ordinary.clientHeight,
    'ordinary fixed-size textarea unexpectedly auto-grew');

  await click('#textarea-grow-fill');await settle();
  const controlled=await read();
  assert.equal(controlled.fields.controlled.value,'seed\nline two\nline three\nline four\nline five\nline six');
  sameWidth(before.fields.controlled,controlled.fields.controlled,'controlled textarea');
  assert.ok(controlled.fields.controlled.height>before.fields.controlled.height+8,'controlled value did not grow natively');
  await click('#textarea-grow-clear');await settle();
  const cleared=await read();
  assert.equal(cleared.fields.controlled.value,'seed');
  assert.ok(Math.abs(cleared.fields.controlled.height-before.fields.controlled.height)<=1,'controlled value did not shrink natively');
  assertHosts(cleared);
}
