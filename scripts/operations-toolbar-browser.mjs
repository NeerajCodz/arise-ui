import assert from 'node:assert/strict';

function captureToolbar() {
  const by=suffix=>document.getElementById('op-toolbar-'+suffix);
  const ids=['horizontal','group','inspect','blocked','skip','separator','query','guide','locked-group','locked','locked-link','locked-input','visibility-continue',
    'vertical','up','down','vertical-separator','rtl','rtl-first','rtl-second'];
  if(ids.some(id=>!by(id)))return null;
  const parts={};
  for(const id of ids){
    const n=by(id),s=getComputedStyle(n),box=n.getBoundingClientRect();
    parts[id]={tag:n.tagName,role:n.getAttribute('role'),type:n.getAttribute('type'),href:n.getAttribute('href'),
      orientation:n.getAttribute('aria-orientation'),slot:n.dataset.slot,disabled:n.disabled??null,nativeDisabled:n.matches(':disabled'),
      ariaDisabled:n.getAttribute('aria-disabled'),dataDisabled:n.hasAttribute('data-disabled'),
      tab:n.getAttribute('tabindex'),name:n.getAttribute('name'),label:n.getAttribute('aria-label'),
      ref:n.dataset.toolbarNativeRef,editable:n.isContentEditable,className:n.className,inlineMargin:n.style.marginInlineStart,
      rect:[box.left,box.top,box.right,box.bottom],color:s.color,bg:s.backgroundColor,border:s.borderTopStyle,
      outline:[s.outlineStyle,parseFloat(s.outlineWidth),s.outlineColor],transition:s.transitionDuration,
      focused:n.matches(':focus-visible')};
  }
  const q=by('query'),l=by('locked-input'),active=document.activeElement;
  const stops=suffix=>[...by(suffix).querySelectorAll('[tabindex="0"]')].map(node=>node.id);
  return {parts,focus:active?.id,documentFocus:document.hasFocus(),horizontalStops:stops('horizontal'),
    verticalStops:stops('vertical'),rtlStops:stops('rtl'),query:[q.value,q.selectionStart,q.selectionEnd,q.readOnly],
    locked:[l.value,l.readOnly],formData:Object.fromEntries(new FormData(by('form'))),
    actions:Number(by('actions').textContent),submits:Number(by('submits').textContent),submitted:by('submitted').textContent,
    hash:location.hash,forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    width:window.innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
    impostors:by('lab').querySelectorAll('[data-toolbar-impostor]').length,
    trusted:window.__ariseToolbarEvents?.events??[]};
}
function watchToolbarKeys(){
  window.__ariseToolbarEvents?.stop();
  const events=[];
  const types=['keydown','keypress','keyup','click'];
  const record=event=>{
    const keyboard=event instanceof KeyboardEvent;
    events.push({type:event.type,key:keyboard?event.key:null,id:event.target.id,trusted:event.isTrusted,
      charCode:keyboard?event.charCode:null,detail:event.type==='click'?event.detail:null});
    if(events.length>160)events.shift();
  };
  types.forEach(type=>document.addEventListener(type,record,true));
  window.__ariseToolbarEvents={events,stop:()=>types.forEach(type=>document.removeEventListener(type,record,true))};
}
const prefix='op-toolbar-';
export function assertToolbarNative(s,initial=true) {
  assert.ok(s,'actual Toolkit toolbar hosts missing');
  const p=s.parts;
  assert.deepEqual([p.horizontal.tag,p.horizontal.role,p.horizontal.orientation,p.horizontal.label,p.horizontal.slot,p.horizontal.ref],
    ['DIV','toolbar','horizontal','Operations','toolbar','DIV']);
  assert.deepEqual([p.group.tag,p.group.role,p.group.ref],['DIV','group','DIV']);
  assert.deepEqual([p.inspect.tag,p.inspect.type,p.inspect.role,p.inspect.ref],['BUTTON','button',null,'BUTTON']);
  assert.match(p.inspect.className,/\barise-toolbar__button\b/);
  assert.match(p.inspect.className,/\bcaller-command-button\b/);
  assert.equal(p.inspect.inlineMargin,'2px','actual author inline style');
  assert.deepEqual([p.blocked.disabled,p.blocked.ariaDisabled,p.blocked.dataDisabled],[false,'true',true]);
  assert.deepEqual([p.skip.disabled,p.skip.ariaDisabled,p.skip.tab,p.skip.nativeDisabled],[true,null,null,true]);
  assert.deepEqual([p.separator.tag,p.separator.role,p.separator.orientation,p.separator.ref,p.separator.tab],['DIV','separator','vertical','DIV',null]);
  assert.deepEqual([p.query.tag,p.query.type,p.query.label,p.query.name,p.query.ref],['INPUT','text','Filter commands','query','INPUT']);
  assert.deepEqual([p.guide.tag,p.guide.href,p.guide.ref],['A','#op-toolbar-reference','A']);
  assert.deepEqual([p.locked.disabled,p.locked.ariaDisabled,p['locked-link'].href,p['locked-link'].ariaDisabled],
    [false,'true','#unavailable','true']);
  assert.deepEqual(s.locked,['Locked',true]);
  assert.deepEqual([p.vertical.role,p.vertical.orientation,p['vertical-separator'].orientation],['toolbar','vertical','horizontal']);
  assert.deepEqual([p.rtl.role,p.rtl.orientation],['toolbar','horizontal']);
  assert.equal(s.impostors,0,'untyped caller cannot substitute native hosts');
  assert.ok(Object.values(p).every(part=>!part.editable),'fixed root/parts are not contenteditable');
  assert.deepEqual([p.horizontal.tab,p.group.tab,p.separator.tab],[null,null,null],'containers/divider do not add stops');
  for(const stops of [s.horizontalStops,s.verticalStops,s.rtlStops])assert.equal(stops.length,1,'one native Tab stop per toolbar');
  if(initial){
    assert.deepEqual([s.horizontalStops,s.verticalStops,s.rtlStops],
      [[prefix+'inspect'],[prefix+'up'],[prefix+'rtl-first']]);
    assert.deepEqual(s.formData,{query:'ABC'});
    assert.equal(s.query[0],'ABC');
  }
}
export function assertToolbarWidth(s,width) {
  assert.equal(s.width,width);
  assert.ok(s.client>0&&s.scroll<=s.client+1,'actual containing page must not overflow: '+JSON.stringify([s.width,s.client,s.scroll]));
  const p=s.parts;
  const horizontal=['group','inspect','blocked','skip','separator','query','guide','locked-group','locked','locked-link','locked-input'];
  const vertical=['up','down','vertical-separator'];
  const rtl=['rtl-first','rtl-second'];
  for(const [root,children] of [['horizontal',horizontal],['vertical',vertical],['rtl',rtl]]){
    const outer=p[root].rect;
    assert.ok(outer[0]>=-1&&outer[2]<=s.client+1,root+': within real viewport');
    for(const id of children) {
      const r=p[id].rect;
      assert.ok(r[2]>r[0]&&r[3]>r[1]&&r[0]>=outer[0]-1&&r[2]<=outer[2]+1&&r[1]>=outer[1]-1&&r[3]<=outer[3]+1,id+': native part fits command rail');
    }
  }
}
export function assertToolbarFocus(s,id,mode='normal'){
  const p=s.parts[id];
  assert.equal(s.focus,prefix+id,'actual keyboard focus target');
  assert.equal(s.documentFocus,true);
  assert.equal(p.focused,true,'actual focus-visible');
  assert.ok(p.outline[0]!=='none'&&p.outline[1]>=2&&typeof p.outline[2]==='string'&&p.outline[2]!=='transparent'&&p.outline[2]!=='rgba(0, 0, 0, 0)',id+': visible 2px focus ink');
  if(mode==='forced')assert.equal(s.forced,true);
}
export function toolbarKeyboardEvents(name){
  const keys={Tab:[9,'Tab'],Enter:[13,'Enter'],' ':[32,'Space'],ArrowLeft:[37,'ArrowLeft'],ArrowUp:[38,'ArrowUp'],
    ArrowRight:[39,'ArrowRight'],ArrowDown:[40,'ArrowDown'],Home:[36,'Home'],End:[35,'End']};
  const [number,code]=keys[name];
  const params={key:name,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
  // A DOM key alone is not a character-bearing CDP keydown. Native button Enter
  // activates from the CR keypress. Space activates from keyup on its pressed host.
  const text=name==='Enter'?'\r':name===' '?' ':undefined;
  return [{type:'keyDown',...params,...(text===undefined?{}:{text,unmodifiedText:text})},{type:'keyUp',...params}];
}
async function key(send,name){
  for(const event of toolbarKeyboardEvents(name))await send('Input.dispatchKeyEvent',event);
}
export function assertToolbarActivation(before,after,name){
  assertToolbarFocus(after,'inspect');
  assert.deepEqual([after.parts.inspect.tag,after.parts.inspect.type],['BUTTON','button']);
  assert.deepEqual([after.actions,after.submits],[before.actions+1,0],
    'one actual native '+name+' action without submitting the form');
  const enter=name==='Enter',id=prefix+'inspect';
  const down={type:'keydown',key:name,id,trusted:true,charCode:0,detail:null};
  const press={...down,type:'keypress',charCode:enter?13:32};
  const up={...down,type:'keyup'};
  const click={type:'click',key:null,id,trusted:true,charCode:null,detail:0};
  assert.deepEqual(after.trusted.slice(before.trusted.length),enter?[down,press,click,up]:[down,press,up,click],
    'ordered, trusted native activation on the actual '+name+' target');
}

function captureVisibility() {
  const by=suffix=>document.getElementById('op-toolbar-'+suffix);
  const field=by('dynamic'),root=by('visibility'),all=by('all-excluded');
  if(!field||!root||!all)return null;
  const stops=host=>[...host.querySelectorAll('[tabindex="0"]')].map(node=>node.id);
  const locked=by('nested-locked-input'), lockedLink=by('nested-locked-link');
  return {hidden:field.hidden,fieldTab:field.tabIndex,fieldDisabled:field.disabled,fieldName:field.name,
    fieldRef:field.dataset.toolbarNativeRef,fieldValue:field.value,stops:stops(root),allStops:stops(all),
    inert:by('inert-command').inert,groupHidden:by('excluded-group').hidden,groupTab:by('excluded-link').tabIndex,
    allInert:by('all-link').closest('[inert]')!==null,excludedHref:by('excluded-link').getAttribute('href'),
    releases:Number(by('visibility-releases').textContent),
    names:[root.getAttribute('aria-label'),root.getAttribute('aria-labelledby'),root.className,root.style.opacity],
    data:Object.fromEntries(new FormData(by('visibility-form'))),active:document.activeElement?.id,
    locked:[locked.getAttribute('aria-disabled'),locked.readOnly,lockedLink.getAttribute('aria-disabled'),lockedLink.getAttribute('href')],
    focusVisible:field.matches(':focus-visible'),documentFocus:document.hasFocus()};
}
export function assertToolbarExclusion(s,value) {
  assert.equal(s.hidden,true,'control keeps actual native hidden');
  assert.deepEqual([s.fieldTab,s.fieldDisabled,s.fieldName,s.fieldRef],[-1,false,'held','INPUT']);
  assert.deepEqual([s.inert,s.groupHidden,s.groupTab,s.allInert],[true,true,-1,true]);
  assert.deepEqual(s.stops,[prefix+'visibility-continue'],'only genuinely visible command owns the Tab stop');
  assert.deepEqual(s.allStops,[],'all excluded commands must not manufacture a Tab stop');
  assert.equal(s.excludedHref,'#op-toolbar-reference');
  assert.deepEqual(s.names,['Commands',prefix+'visibility-name','arise-toolbar visibility-caller','0.9']);
  assert.deepEqual(s.locked,['true',true,'true','#nested-locked']);
  assert.deepEqual(s.data,{held:value,static:'grouped'},'native hidden fields stay successful, with caller names and values');
}
async function proveToolbarExclusion({send,evaluate,choose,press,focus,poll,health,settle}){
  const read=()=>evaluate('('+captureVisibility.toString()+')()');
  const initial=await poll('real excluded native Toolbar controls and refs',async()=>{
    const s=await read();return s?.fieldRef==='INPUT'?s:null;
  },health);
  assertToolbarExclusion(initial,'retained');
  await choose('visibility-before');await press('Tab');assertToolbarFocus(await focus('visibility-continue'),'visibility-continue');
  await press('Tab');await focus('visibility-after');
  await choose('all-before');await press('Tab');await focus('all-after');
  await choose('nested-locked-link');await settle();
  assert.notEqual(await evaluate('location.hash'),'#nested-locked','real nested disabled link cannot navigate');
  await choose('visibility-toggle');
  await poll('controlled toolbar field revealed and caller ref replaced',async()=>{
    const s=await read(); return s?.hidden===false&&s.fieldRef==='INPUT'&&s.releases>initial.releases?s:null;
  },health);
  await choose('visibility-continue');await press('Home');
  const reached=await poll('trusted Home reaches newly visible Toolbar input',async()=>{
    const s=await read();return s?.active===prefix+'dynamic'?s:null;
  },health);
  assert.deepEqual([reached.fieldValue,reached.focusVisible,reached.documentFocus],['retained',true,true]);
  assert.ok(await evaluate('window.__ariseToolbarEvents.events.some(event=>event.type==="keydown"&&event.key==="Home"&&event.id==="op-toolbar-visibility-continue"&&event.trusted)'),
    'one actual trusted key opened the visibility-navigation witness');
  await send('Input.insertText',{text:'!'});
  const edited=await poll('native controlled value changes',async()=>{
    const s=await read();return s?.fieldValue==='!retained'?s:null;
  },health);
  assert.equal(edited.data.held,'!retained');
  await choose('visibility-toggle');
  const excluded=await poll('controlled value and native ref survive excluding command again',async()=>{
    const s=await read();return s?.hidden&&s.fieldRef==='INPUT'&&s.releases>edited.releases?s:null;
  },health);
  assertToolbarExclusion(excluded,'!retained');
  await choose('visibility-before');await press('Tab');assertToolbarFocus(await focus('visibility-continue'),'visibility-continue');
}

export async function assertOperationsToolbar({send,evaluate,click,poll,settle,viewport,setMedia,health=()=>{}}) {
  const read=()=>evaluate('('+captureToolbar.toString()+')()');
  const choose=suffix=>click('#'+prefix+suffix);
  const press=name=>key(send,name);
  const focus=async suffix=>poll('actual Toolbar keyboard '+suffix,async()=>{
    const state=await read();return state?.focus===prefix+suffix?state:null;
  },health);
  const media=setMedia??(async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});await settle();
  });
  const originalHash=await evaluate('location.hash');
  try{
    await viewport(1440);await media(false,false);
    const initial=await poll('real public Toolbar native hosts and refs',async()=>{
      const state=await read();return state?.parts.inspect.ref==='BUTTON'&&state?.parts.query.ref==='INPUT'&&state?.parts.guide.ref==='A'?state:null;
    },health);
    assertToolbarNative(initial);assertToolbarWidth(initial,1440);
    await evaluate('('+watchToolbarKeys.toString()+')()');
    await choose('before');assert.equal((await read()).focus,prefix+'before');
    await press('Tab');assertToolbarFocus(await focus('inspect'),'inspect');
    for(const name of ['Enter',' ']){
      const before=await focus('inspect');assertToolbarFocus(before,'inspect');
      await press(name);await settle();
      const after=await read();assertToolbarActivation(before,after,name);
      console.log('PASS: Toolbar native '+(name===' '?'Space':name)+' activates exactly once without submit, trusted key/click trace');
    }
    assert.deepEqual([(await read()).actions,(await read()).submits],[2,0],'both real native activations, neither submits');
    await press('ArrowRight');assertToolbarFocus(await focus('blocked'),'blocked');
    await press('Enter');await press(' ');await settle();
    assert.deepEqual([(await read()).actions,(await read()).submits],[2,0],'aria-disabled focusable control cannot activate');
    await press('Home');assertToolbarFocus(await focus('inspect'),'inspect');
    await press('ArrowRight');await focus('blocked');
    await press('ArrowRight');assertToolbarFocus(await focus('query'),'query');
    assert.deepEqual((await read()).query,['ABC',3,3,false],'native field enters with actual end caret');
    await press('ArrowLeft');await settle();
    assert.deepEqual([(await read()).focus,(await read()).query],[prefix+'query',['ABC',2,2,false]],'arrow inside actual text stays in field');
    await press('ArrowRight');await settle();
    assert.equal((await read()).query[1],3);
    await press('ArrowRight');assertToolbarFocus(await focus('guide'),'guide');
    await press('ArrowRight');assertToolbarFocus(await focus('locked'),'locked');
    await press('Enter');await settle();assert.equal((await read()).actions,2,'disabled group action must not fire');
    await press('ArrowRight');assertToolbarFocus(await focus('locked-link'),'locked-link');
    const hash=(await read()).hash;
    await press('Enter');await settle();assert.equal((await read()).hash,hash,'disabled native link must not navigate');
    await press('ArrowRight');assertToolbarFocus(await focus('locked-input'),'locked-input');
    assert.deepEqual((await read()).locked,['Locked',true],'focusable disabled text field is read-only');
    await press('Tab');await focus('after');
    const trusted=(await read()).trusted;
    for(const [key,id] of [['Tab','before'],['Enter','inspect'],[' ','inspect'],['ArrowRight','blocked'],['ArrowLeft','query'],['Enter','locked-link'],['Tab','locked-input']])
      assert.ok(trusted.some(event=>event.type==='keydown'&&event.key===key&&event.id===prefix+id&&event.trusted),'actual trusted key '+key+' '+id);
    await choose('submit');await settle();
    assert.deepEqual([(await read()).submits,JSON.parse((await read()).submitted)],[1,{query:'ABC'}],'native FormData and submit preserved');
    await choose('guide');await poll('actual native fragment link',async()=>((await read()).hash==='#op-toolbar-reference'),health);
    await choose('locked-link');await settle();assert.equal((await read()).hash,'#op-toolbar-reference','disabled native pointer link remains blocked');
    await choose('vertical-before');await press('Tab');assertToolbarFocus(await focus('up'),'up');
    await press('ArrowUp');await settle();assert.equal((await read()).focus,prefix+'up','vertical loop=false does not wrap');
    await press('ArrowDown');assertToolbarFocus(await focus('down'),'down');
    await press('Home');await focus('up');await press('End');await focus('down');
    await press('Tab');await focus('vertical-after');
    await choose('rtl-before');await press('Tab');assertToolbarFocus(await focus('rtl-first'),'rtl-first');
    await press('ArrowLeft');assertToolbarFocus(await focus('rtl-second'),'rtl-second');
    await press('ArrowRight');await focus('rtl-first');await press('Tab');await focus('rtl-after');
    await proveToolbarExclusion({send,evaluate,choose,press,focus,poll,health,settle});
    await viewport(320);await media(true,false);
    await choose('vertical-before');await press('Tab');
    const forced=await focus('down');assertToolbarFocus(forced,'down','forced');
    const systemInk=await evaluate('(()=>{const node=document.createElement("span");node.style.color="Highlight";document.body.append(node);const color=getComputedStyle(node).color;node.remove();return color})()');
    assert.equal(forced.parts.down.outline[2],systemInk,'actual system Highlight focus color');
    assertToolbarNative(forced,false);assertToolbarWidth(forced,320);
    assert.ok(Object.values(forced.parts).filter(p=>['BUTTON','INPUT','A'].includes(p.tag)).every(p=>p.transition==='0s'),'forced colors static');
    await media(false,true);const reduced=await read();assert.equal(reduced.reduced,true);
    assertToolbarWidth(reduced,320);
    assert.ok(Object.values(reduced.parts).filter(p=>['BUTTON','INPUT','A'].includes(p.tag)).every(p=>p.transition==='0s'),'reduced motion static');
  }finally{
    await evaluate('window.__ariseToolbarEvents?.stop();delete window.__ariseToolbarEvents');
    await evaluate('history.replaceState(history.state,"",location.pathname+location.search+'+JSON.stringify(originalHash)+')');
    await viewport(1440);await media(false,false);
  }
}
