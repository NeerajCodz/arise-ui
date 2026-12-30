import assert from 'node:assert/strict';

// Separate public caller-owned manual tabs fixture. The original strict
// post-pointer Quantum re-entry witness must already pass before this runs.
export function quantumCallerTabsSnapshot() {
  const list=document.getElementById('quantum-caller-list'),active=document.activeElement;
  if(!list)return null;
  const describe=id=>{
    const tab=document.getElementById(id);if(!tab)return null;
    const panel=document.getElementById(tab.getAttribute('aria-controls')||'');
    const visible=panel&&!panel.hidden&&panel.getClientRects().length>0;
    return {id,tag:tab.tagName,role:tab.getAttribute('role'),selected:tab.getAttribute('aria-selected'),
      disabled:tab.disabled,registered:tab.hasAttribute('data-radix-collection-item'),nearest:tab.closest('[role="tablist"]')?.id,
      panel:visible?{role:panel.getAttribute('role'),text:panel.textContent.trim()}:null};
  };
  return {list:{id:list.id,tag:list.tagName,role:list.getAttribute('role'),orientation:list.getAttribute('aria-orientation'),
    listRef:list.dataset.quantumListRef,callerRef:list.dataset.quantumCallerRef,order:list.dataset.quantumFocusOrder,
    parentPrevented:list.dataset.quantumParentPrevented,parentTrusted:list.dataset.quantumParentTrusted,childTrusted:list.dataset.quantumChildTrusted,
    keys:JSON.parse(list.dataset.quantumKeys??'[]')},
    active:active?{id:active.id,tag:active.tagName,role:active.getAttribute('role'),visible:active.matches(':focus-visible')}:null,
    tabs:['quantum-caller-a','quantum-caller-disabled','quantum-caller-b'].map(describe)};
}

export function assertQuantumCallerTabs(state,expected) {
  const evidence=JSON.stringify(state).slice(0,3000);
  assert.ok(state?.list&&state.tabs?.length===3&&state.tabs.every(Boolean),'actual caller tab hosts: '+evidence);
  const {list,tabs,active}=state;
  assert.equal(list.id,'quantum-caller-list',evidence);
  assert.deepEqual([list.tag,list.role,list.orientation,list.listRef,list.callerRef],['SECTION','tablist','horizontal','SECTION','SECTION'],evidence);
  for(const [index,tab] of tabs.entries()) {
    assert.deepEqual([tab.tag,tab.role,tab.registered,tab.nearest,tab.disabled],['BUTTON','tab',true,list.id,index===1],evidence);
    assert.equal(tab.selected,index===expected.selected?'true':'false',evidence);
  }
  assert.deepEqual(tabs[expected.selected].panel,{role:'tabpanel',text:expected.selected===0?'First manual panel':'Second manual panel'},evidence);
  if(expected.focus) {
    assert.equal(active?.id,expected.focus,evidence);
    assert.equal(active?.tag,expected.focus===list.id?'SECTION':'BUTTON',evidence);
    assert.equal(active?.role,expected.focus===list.id?'tablist':expected.focus==='quantum-caller-before'?null:'tab',evidence);
    if(expected.keyboard)assert.equal(active?.visible,true,evidence);
  }
  if(expected.prevented)assert.deepEqual([list.order,list.parentPrevented,list.parentTrusted,list.childTrusted],['child|parent','true','true','true'],evidence);
  if(expected.keys)assert.deepEqual(list.keys,expected.keys,evidence);
  return true;
}

export async function runPackedQuantumCallerTabsCanary({send,evaluate,poll,health,click,key,settle}) {
  const snap=()=>evaluate('('+quantumCallerTabsSnapshot.toString()+')()');
  const check=(label,expected)=>poll('actual Quantum manual caller '+label,async()=>assertQuantumCallerTabs(await snap(),expected),health);
  const origin='quantum-caller-before',list='quantum-caller-list',a='quantum-caller-a',b='quantum-caller-b';
  await check('initial native roles, Slot refs and panel',{selected:0});
  await click('#'+origin);await check('native origin focus',{selected:0,focus:origin});
  await key('Tab','Tab',9);
  // Unlike the unblocked normal fixture, this actual caller explicitly
  // prevents root entry. Both Slot handlers must run in order and no fallback
  // may override its decision to keep the list itself focused.
  await check('intentional caller prevention',{selected:0,focus:list,keyboard:true,prevented:true});
  await click('#'+a);await check('selected pointer focus',{selected:0,focus:a,prevented:true});
  await key('ArrowRight','ArrowRight',39);
  await check('manual ArrowRight skips disabled without selecting',{selected:0,focus:b,keyboard:true,prevented:true,
    keys:[{key:'ArrowRight',id:a,trusted:true,shift:false}]});
  await key(' ','Space',32);
  await check('manual Space selects the focused tab',{selected:2,focus:b,keyboard:true,prevented:true,
    keys:[{key:'ArrowRight',id:a,trusted:true,shift:false},{key:' ',id:b,trusted:true,shift:false}]});
  const shiftTab={key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9,modifiers:8};
  await send('Input.dispatchKeyEvent',{type:'keyDown',...shiftTab});await send('Input.dispatchKeyEvent',{type:'keyUp',...shiftTab});await settle();
  await check('trusted Shift+Tab leaves the list',{selected:2,focus:origin,keyboard:true,prevented:true,
    keys:[{key:'ArrowRight',id:a,trusted:true,shift:false},{key:' ',id:b,trusted:true,shift:false},{key:'Tab',id:b,trusted:true,shift:true}]});
  console.log('PASS: actual Quantum caller SECTION refs and child→parent prevention, native manual ArrowRight skips disabled, Space selects, Shift+Tab leaves');
}
