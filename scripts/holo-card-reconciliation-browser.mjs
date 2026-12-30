import assert from 'node:assert/strict';

const marker='__ariseHoloReconciliation';
const ids=['consumer-holo-reconcile','holo-reconcile-input','holo-reconcile-action'];

function reconciliationSnapshot(ids,marker) {
  const [host,input,action]=ids.map(id=>document.getElementById(id));
  const toggle=document.getElementById('holo-reconcile-toggle'),report=document.getElementById('holo-reconcile-refs');
  if(!host||!input||!action||!toggle||!report?.textContent)return null;
  const s=getComputedStyle(host),original=window[marker],life=JSON.parse(report.textContent);
  return {
    fallback:toggle.getAttribute('aria-pressed'),shape:host.classList.contains('arise-holo-card-frame'),
    rings:host.querySelectorAll(':scope > .arise-holo-card-frame__ring').length,clip:s.clipPath,border:s.borderTopWidth,
    padding:host.style.padding,tag:host.tagName,children:[...host.children].filter(el=>!el.matches('.arise-holo-card-frame__ring')).map(el=>el.id),
    value:input.value,count:action.textContent,focused:document.activeElement===input,life,
    same:original?original.map((node,i)=>node===[host,input,action][i]):null,
    connected:original?original.map(node=>node.isConnected):null,
    trusted:[toggle.dataset.holoTrustedDown??null,toggle.dataset.holoTrustedClick??null],
  };
}

export async function assertHoloCardReconciliation({send,evaluate,click,key,poll,health}) {
  const read=()=>evaluate('('+reconciliationSnapshot.toString()+')('+JSON.stringify(ids)+','+JSON.stringify(marker)+')');
  const initial=await poll('actual mounted public Holo caller children and refs',async()=>{
    const s=await read();return s?.life.refs.every((ref,i)=>ref===ids[i])?s:null;
  },health);
  assert.equal(initial.tag,'DIV');assert.equal(initial.fallback,'false');
  assert.equal(initial.shape,true);assert.equal(initial.rings,1);assert.match(initial.clip,/^polygon\(/);assert.equal(initial.border,'0px');
  assert.deepEqual(initial.children,ids.slice(1));
  assert.ok(initial.life.attach.every((count,i)=>count-initial.life.cleanup[i]===1),'one live native ref per real mounted caller node');
  assert.equal(initial.value,'initial');assert.equal(initial.count,'Count 0');
  await evaluate(`(() => {if(window[${JSON.stringify(marker)}])throw Error('Holo reference marker already exists');
    window[${JSON.stringify(marker)}]=${JSON.stringify(ids)}.map(id=>document.getElementById(id));})()`);
  const edit=async(text)=>{
    await click('#holo-reconcile-input');await key('End','End',35);await send('Input.insertText',{text});
  };
  const check=async(fallback,value,count)=>{
    const s=await poll('actual mounted Holo eligibility '+fallback,async()=>{
      const state=await read();return state?.fallback===String(fallback)&&state.shape===!fallback&&state.rings===(fallback?0:1)
        &&(fallback?state.clip==='none'&&state.border==='1px':state.clip.startsWith('polygon(')&&state.border==='0px')?state:null;
    },health);
    assert.equal(s.tag,'DIV');assert.deepEqual(s.children,ids.slice(1));
    assert.deepEqual(s.same,[true,true,true],'Holo native host and both caller child DOM nodes must survive');
    assert.deepEqual(s.connected,[true,true,true]);
    assert.deepEqual(s.life,initial.life,'Holo ref attachments or cleanup changed after contour opt-in');
    assert.equal(s.value,value,'Holo stateful caller input reset');
    assert.equal(s.count,'Count '+count,'Holo stateful keyed action reset');
    assert.equal(s.focused,true,'Holo input lost native focus during contour opt-in');
    assert.deepEqual(s.trusted,['true','true'],'Holo opt-in change was not driven by real pointer events');
    if(fallback){assert.equal(s.clip,'none');assert.equal(s.border,'1px');assert.equal(s.padding,'8px');}
    else{assert.match(s.clip,/^polygon\(/);assert.equal(s.border,'0px');assert.equal(s.padding,'');}
  };
  try {
    await click('#holo-reconcile-action');await edit('-edited');
    const edited=await poll('actual Holo stateful caller edits',async()=>{const s=await read();return s?.value==='initial-edited'&&s.count==='Count 1'?s:null;},health);
    assert.equal(edited.focused,true);
    await click('#holo-reconcile-toggle');await check(true,'initial-edited',1);
    // Both original caller children remain functional on the native path, and
    // their updated state must likewise survive the reverse transition.
    await click('#holo-reconcile-action');await edit('-native');
    await click('#holo-reconcile-toggle');await check(false,'initial-edited-native',2);
    console.log('PASS: actual packed Holo Card shape/native/shape with same DIV, two keyed caller nodes, input/counter state, focus, refs and trusted toggles');
  } finally {await evaluate('delete window['+JSON.stringify(marker)+']');}
}
