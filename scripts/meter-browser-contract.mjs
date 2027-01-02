import assert from 'node:assert/strict';
import { assertBrowserOutline, assertForcedFocus } from './outline-pixel-contract.mjs';

export function meterLabSnapshot() {
  const section=document.getElementById('meter-resource-lab');
  if(!section)return null;
  const rect=element=>{
    const {left,right,top,bottom,width,height}=element.getBoundingClientRect();
    return {left,right,top,bottom,width,height};
  };
  const read=(id)=>{
    const root=document.getElementById(id);
    const label=root?.querySelector('[data-slot="meter-label"]');
    const value=root?.querySelector('[data-slot="meter-value"]');
    const track=root?.querySelector('[data-slot="meter-track"]');
    const indicator=root?.querySelector('[data-slot="meter-indicator"]');
    if(!root||!label||!value||!track||!indicator)return null;
    const style=getComputedStyle(indicator),trackStyle=getComputedStyle(track),rootStyle=getComputedStyle(root);
    const labelId=root.getAttribute('aria-labelledby');
    return {root:{...rect(root),tag:root.tagName,role:root.getAttribute('role'),tab:root.tabIndex,
      now:root.getAttribute('aria-valuenow'),min:root.getAttribute('aria-valuemin'),max:root.getAttribute('aria-valuemax'),
      valueText:root.getAttribute('aria-valuetext'),labelId,name:label.textContent.trim(),
      computedPercentage:parseFloat(rootStyle.getPropertyValue('--meter-value')),clientWidth:root.clientWidth,scrollWidth:root.scrollWidth,
      interactive:root.querySelectorAll('button,input,select,[tabindex="0"],[role="slider"]').length,direction:rootStyle.direction},
      label:{tag:label.tagName,id:label.id,name:label.textContent.trim(),linked:document.getElementById(labelId)===label},
      value:{tag:value.tagName,text:value.textContent.trim(),hidden:value.getAttribute('aria-hidden')},
      track:{...rect(track),tag:track.tagName,clip:trackStyle.clipPath,background:trackStyle.backgroundColor},
      indicator:{...rect(indicator),tag:indicator.tagName,hidden:indicator.getAttribute('aria-hidden'),
        display:style.display,visibility:style.visibility,inlinePercent:parseFloat(indicator.style.width),
        background:style.backgroundColor,duration:style.transitionDuration.split(',').map(parseFloat),
        properties:style.transitionProperty.split(',').map(s=>s.trim()),
        animations:indicator.getAnimations().filter(a=>!['finished','idle'].includes(a.playState)&&a.transitionProperty==='width').map(a=>a.transitionProperty)},
    };
  };
  const forced=matchMedia('(forced-colors: active)').matches;
  let systemColors=null;
  if(forced){
    const probe=document.createElement('span');
    probe.hidden=true;probe.style.forcedColorAdjust='none';probe.style.color='Highlight';probe.style.backgroundColor='Canvas';
    document.body.append(probe);
    try{const style=getComputedStyle(probe);systemColors={highlight:style.color,canvas:style.backgroundColor};}finally{probe.remove();}
  }
  return {viewport:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
    scrollX,forced,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,systemColors,
    section:rect(section),refs:document.getElementById('meter-ref-tags')?.textContent,
    controls:[...section.querySelectorAll('button[id^=meter-set-]')].map(el=>({...rect(el),id:el.id,type:el.type,tag:el.tagName})),
    resource:read('meter-resource'),sensor:read('meter-sensor')};
}

function assertReading(state,{name,value,min,max,text,visible,percent},{reduced,forced,systemColors,client}) {
  assert.ok(state,'actual public Meter is missing');
  const {root,label,value:display,track,indicator}=state;
  const geometry=JSON.stringify({name,root,track,indicator});
  assert.deepEqual([root.tag,root.role,root.tab,root.interactive],['DIV','meter',-1,0],name+' is a read-only measurement');
  assert.deepEqual([root.now,root.min,root.max,root.valueText],[String(value),String(min),String(max),text],name+' accessible value');
  assert.equal(root.name,name);
  assert.deepEqual([label.tag,label.id,label.name,label.linked],['SPAN',root.labelId,name,true],name+' accessible label linkage');
  assert.ok(root.labelId);
  assert.deepEqual([display.tag,display.text,display.hidden],['SPAN',visible,'true'],name+' formatted visible value is not read twice');
  assert.equal(root.computedPercentage,percent);
  assert.ok(root.left>=-1&&root.right<=client+1&&root.width>0&&root.scrollWidth<=root.clientWidth+1,'meter root overflow: '+geometry);
  assert.equal(track.tag,'DIV');assert.ok(track.clip.startsWith('polygon('),'cut-corner track missing');
  assert.ok(track.width>0&&track.height>=12&&track.left>=root.left-1&&track.right<=root.right+1,'track outside root: '+geometry);
  assert.deepEqual([indicator.tag,indicator.hidden,indicator.display,indicator.visibility],['DIV','true','block','visible']);
  assert.equal(indicator.inlinePercent,percent,'vendor percentage');
  assert.ok(Math.abs(indicator.width-track.width*percent/100)<1.5,'actual measured fill width: '+geometry);
  assert.ok(indicator.left>=track.left-1&&indicator.right<=track.right+1&&
    Math.abs(indicator.height-track.height)<1.5,'fill outside its track: '+geometry);
  assert.ok(Math.abs((root.direction==='rtl'?indicator.right-track.right:indicator.left-track.left))<1.5,'fill is not at logical start: '+geometry);
  assert.deepEqual(indicator.animations,[],'width transition did not settle');
  assert.ok(indicator.background&&!['rgba(0, 0, 0, 0)','transparent'].includes(indicator.background)&&indicator.background!==track.background,
    'reading fill lost visible contrast');
  if(reduced)assert.ok(indicator.duration.every(n=>n===0),'reduced-motion meter still transitions');
  else assert.ok(indicator.properties.includes('width')&&indicator.duration.some(n=>n>0&&n<=.3),'finite width motion missing');
  if(forced){
    assert.ok(systemColors,'missing actual forced system colors');
    assert.equal(indicator.background,systemColors.highlight,'forced fill must remain Highlight');
    assert.equal(track.background,systemColors.canvas,'forced track must remain Canvas');
  }
}

// The gallery has three explicit native buttons that change a passive
// measurement. Keep one separate accessible result; do not make the Meter
// itself focusable or a second live region. The initial result stays empty.
function beginMeterResourceStatusWitness(){
  const section=document.getElementById('meter-resource-lab'),meter=document.getElementById('meter-resource'),
    status=document.getElementById('meter-resource-status'),buttons=[...section?.querySelectorAll('button[id^=meter-set-]')??[]];
  if(!section||!meter||!status||buttons.length!==3)throw Error('actual Resource Meter result or controls missing');
  const controller=new AbortController(),events=[];
  const record=event=>{
    const owner=buttons.find(button=>button===event.target);
    if(owner)events.push([event.type,owner.id,event.key??null,event.isTrusted,event.type==='click'?event.detail:null]);
  };
  for(const type of ['keydown','click'])section.addEventListener(type,record,{capture:true,signal:controller.signal});
  window.__ariseMeterResult={section,meter,status,buttons,events,stop:()=>controller.abort()};
  return true;
}

function meterResourceStatusSnapshot(){
  const held=window.__ariseMeterResult,section=document.getElementById('meter-resource-lab'),meter=document.getElementById('meter-resource'),
    status=document.getElementById('meter-resource-status'),buttons=[...section?.querySelectorAll('button[id^=meter-set-]')??[]];
  if(!held||!section||!meter||!status)return null;
  const exposed=el=>!el.closest('[hidden],[aria-hidden="true"],[inert]')&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility==='visible'&&el.getClientRects().length>0;
  return {same:held.section===section&&held.meter===meter&&held.status===status&&buttons.length===3&&buttons.every((button,i)=>button===held.buttons[i]),
    inside:section.contains(status),outsideMeter:!meter.contains(status),connected:status.isConnected,
    count:[...section.querySelectorAll('[role="status"],[role="alert"],[role="log"],[aria-live="polite"],[aria-live="assertive"],output')].filter(exposed).length,
    status:[status.tagName,status.id,status.getAttribute('role'),status.getAttribute('aria-live'),status.getAttribute('aria-atomic'),
      status.getAttribute('tabindex'),status.className,!!status.closest('[hidden],[aria-hidden="true"],[inert]'),exposed(status),status.textContent.trim()],
    meter:[meter.tagName,meter.getAttribute('role'),meter.getAttribute('aria-valuenow'),meter.getAttribute('aria-valuetext'),meter.tabIndex,
      meter.querySelector('[data-slot="meter-value"]')?.getAttribute('aria-hidden')],
    focus:document.activeElement?.id??'',events:[...held.events]};
}

export function assertMeterResourceStatusSnapshot(state,value,{initial=false,focus,action}={}){
  assert.ok(state?.same&&state.inside&&state.outsideMeter&&state.connected,'same accessible result outside the original native Meter');
  assert.equal(state.count,1,'exactly one exposed gallery result');
  assert.deepEqual(state.status,['P','meter-resource-status','status','polite','true',null,'sr-only',false,true,initial?'':'Mana reserve: '+value+'%']);
  assert.deepEqual(state.meter,['DIV','meter',String(value),value+'%',-1,'true'],'original passive Meter and hidden visual value remain intact');
  if(focus!==undefined)assert.equal(state.focus,focus,'the actual native button keeps keyboard focus');
  if(action){
    const {from,key,button}=action;
    assert.deepEqual(state.events.slice(from),[['keydown',button,key,true,null],['click',button,null,true,0]],
      'one genuine native keyboard button activation, not a scripted result');
  }
}

export function assertMeterResourceStatusAX(state,backend,value){
  assert.deepEqual(state,{backend,axBackend:backend,role:'status',ignored:false,live:'polite',atomic:true,childCount:1,linkedChildren:true,text:['Mana reserve: '+value+'%']},
    'the actual persistent AX node exposes the updated polite atomic result');
}

async function readMeterResourceStatusAX(send,backend){
  const {root}=await send('DOM.getDocument',{depth:0});
  const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#meter-resource-status'});
  assert.ok(nodeId,'actual Resource Meter result node');
  const {node}=await send('DOM.describeNode',{nodeId});
  const {nodes}=await send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:true});
  const first=nodes[0],props=Object.fromEntries((first?.properties??[]).map(x=>[x.name,x.value?.value]));
  assert.equal(node.backendNodeId,backend,'same pinned persistent native result DOM backend');
  assert.equal(first?.backendDOMNodeId,node.backendNodeId,'returned AX status belongs to that exact native result node');
  const childIds=first?.childIds??[],children=childIds.map(id=>nodes.find(x=>x.nodeId===id));
  return {backend:node.backendNodeId,axBackend:first.backendDOMNodeId,role:first.role?.value,ignored:first.ignored,
    live:props.live,atomic:props.atomic,childCount:childIds.length,
    linkedChildren:new Set(childIds).size===childIds.length&&children.every(child=>child&&!child.ignored&&child.role?.value==='StaticText'),
    text:children.map(child=>child?.name?.value)};
}

/** The same pure oracle guards the actual isolated direct, generated-wrapper and gallery apps. */
export function assertMeterLabSnapshot(state,value,{width=1440,reduced=false,forced=false}={}) {
  assert.ok(state,'missing Meter resource lab');
  assert.equal(state.viewport,width);
  assert.equal(state.reduced,reduced);
  assert.equal(state.forced,forced);
  assert.ok(Number.isFinite(state.client)&&state.client>0&&state.client<=width+1&&state.scroll<=state.client+1&&Math.abs(state.scrollX)<=1,
    'resource lab document overflow: '+JSON.stringify({width,client:state.client,scroll:state.scroll,scrollX:state.scrollX}));
  assert.ok(state.section.width>0&&state.section.left>=-1&&state.section.right<=state.client+1,'resource lab host outside viewport');
  assert.equal(state.refs,'DIV/SPAN/SPAN/DIV/DIV','actual public native ref hosts');
  assert.deepEqual(state.controls.map(({id,type,tag})=>[id,type,tag]),[0,68,100].map(n=>['meter-set-'+n,'button','BUTTON']));
  assert.ok(state.controls.every(box=>box.width>=44&&box.height>=44&&box.left>=-1&&box.right<=state.client+1),'meter reading control below 44px or outside viewport');
  const options={reduced,forced,systemColors:state.systemColors,client:state.client};
  assertReading(state.resource,{name:'Mana reserve',value,min:0,max:100,text:value+'%',visible:value+'%',percent:value},options);
  assertReading(state.sensor,{name:'Sensor temperature',value:12.5,min:-20,max:45,text:'Temperature 12,5 °C',visible:'12,5',percent:50},options);
}

export async function assertMeterBrowser({send,evaluate,click,settle,viewport,poll,health,galleryStatus=false}) {
  const read=()=>evaluate('('+meterLabSnapshot.toString()+')()');
  const readStatus=()=>evaluate('('+meterResourceStatusSnapshot.toString()+')()');
  const check=(label,value,options)=>poll(label,async()=>{
    assertMeterLabSnapshot(await read(),value,options);
    if(galleryStatus)assertMeterResourceStatusSnapshot(await readStatus(),value,{initial:value===40});
    return true;
  },health);
  let statusBackend=null;
  const key=async(name,shift=false)=>{
    const code=name===' '?'Space':name,number=name==='Tab'?9:name==='Enter'?13:32;
    const params={key:name,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number,modifiers:shift?8:0};
    const text=name==='Enter'?String.fromCharCode(13):name===' '?' ':undefined;
    await send('Input.dispatchKeyEvent',{type:'keyDown',...params,...(text===undefined?{}:{text,unmodifiedText:text})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
  };
  const verifyAX=async(value)=>assertMeterResourceStatusAX(await readMeterResourceStatusAX(send,statusBackend),statusBackend,value);
  const media=async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[
      {name:'forced-colors',value:forced?'active':'none'},
      {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
    ]});
    await settle();
  };
  const runs=()=>evaluate('window.__ariseMeterWitness?.runs??0');
  const track='#meter-resource [data-slot="meter-track"]';
  try {
    await media(false,false);await viewport(1440);
    await evaluate('window.scrollTo({top:0,left:0,behavior:"instant"})');await settle();
    if(galleryStatus){
      assert.equal(await evaluate('('+beginMeterResourceStatusWitness.toString()+')()'),true);
      const {root}=await send('DOM.getDocument',{depth:0});
      const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#meter-resource-status'});
      assert.ok(nodeId,'original persistent Resource Meter status');
      const {node}=await send('DOM.describeNode',{nodeId});statusBackend=node.backendNodeId;
      assert.ok(statusBackend>0);
    }
    await check('actual Vercel Meter initial resource and localized sensor',40);
    if(galleryStatus){
      // Begin before the real first button and use native Tab, not a scripted
      // focus on the result or meter. Preserve the actual sequential boundary.
      assert.equal(await evaluate(`(() => {
        const first=document.getElementById('meter-set-0');
        const before=[...document.querySelectorAll('*')].filter(node=>node instanceof HTMLElement&&
          (first.compareDocumentPosition(node)&Node.DOCUMENT_POSITION_PRECEDING)&&node.tabIndex>=0&&!node.matches(':disabled')&&
          !node.closest('[hidden],[inert],[aria-hidden="true"]')&&node.getClientRects().length&&getComputedStyle(node).visibility==='visible').at(-1);
        if(!before)return false;before.focus({preventScroll:true});return document.activeElement===before;
      })()`),true);
      await key('Tab');assert.equal(await evaluate('document.activeElement?.id'),'meter-set-0');
    }
    await evaluate(`(() => {
      const indicator=document.querySelector('#meter-resource [data-slot="meter-indicator"]');
      const controller=new AbortController();
      const state={runs:0,stop:()=>controller.abort()};
      indicator.addEventListener('transitionrun',event=>{
        if(event.isTrusted&&event.target===indicator&&event.propertyName==='width')state.runs++;
      },{signal:controller.signal});
      window.__ariseMeterWitness=state;
    })()`);
    for(const value of [0,68,100]){
      const before=await runs();
      let action;
      if(galleryStatus){
        if(value!==0)await key('Tab');
        const button='meter-set-'+value,name=value===68?' ':'Enter';
        assert.equal(await evaluate('document.activeElement?.id'),button);
        action={from:(await readStatus()).events.length,key:name,button};await key(name);
      }else await click('#meter-set-'+value);
      await check('actual Vercel Meter measured reading '+value,value);
      assert.ok(await runs()>before,'ordinary reading did not run a real width transition');
      if(galleryStatus){
        assertMeterResourceStatusSnapshot(await readStatus(),value,{focus:action.button,action});
        await verifyAX(value);
      }
    }
    await assertBrowserOutline(send,evaluate,{selector:track,cuts:[6,0,6,0],stroke:1});
    await viewport(320);await evaluate('window.scrollTo({top:0,left:0,behavior:"instant"})');await settle();
    await check('actual bounded Meter at 320px',100,{width:320});
    await assertBrowserOutline(send,evaluate,{selector:track,cuts:[6,0,6,0],stroke:1});
    await media(false,true);
    const before=await runs();let action;
    if(galleryStatus){
      assert.equal(await evaluate('document.activeElement?.id'),'meter-set-100');await key('Tab',true);
      assert.equal(await evaluate('document.activeElement?.id'),'meter-set-68');
      action={from:(await readStatus()).events.length,key:' ',button:'meter-set-68'};await key(' ');
    }else await click('#meter-set-68');
    await check('actual reduced-motion Meter reading',68,{width:320,reduced:true});
    if(galleryStatus){assertMeterResourceStatusSnapshot(await readStatus(),68,{focus:action.button,action});await verifyAX(68);}
    assert.equal(await runs(),before,'reduced-motion reading unexpectedly animated');
    await media(true,true);
    await check('actual forced-color Meter reading',68,{width:320,reduced:true,forced:true});
    await assertForcedFocus(evaluate,{selector:track,pseudo:'::before',minWidth:1,focused:false});
    if(galleryStatus){
      assertMeterResourceStatusSnapshot(await readStatus(),68,{focus:'meter-set-68'});await verifyAX(68);
      console.log('PASS: same accessible gallery Resource Meter result updates from trusted native keyboard actions at 1440/320, with passive Meter preserved');
    }
    console.log('PASS: actual Vercel UI SDK Arise Meter linked label, localized formatted/ARIA values, native host refs, measured zero/partial/full widths, cut perimeter, real width transitions, 320px reduced/forced colors');
  } finally {
    await evaluate('window.__ariseMeterWitness?.stop(); delete window.__ariseMeterWitness');
    if(galleryStatus)await evaluate('window.__ariseMeterResult?.stop(); delete window.__ariseMeterResult');
    await media(false,false);await viewport(1440);
  }
}

/** The packed fixture deliberately attempts to bypass the public TypeScript API.
 * Observe the mounted hosts, accessible reading, native refs, and actual focus
 * behavior (not just an absence of the tabIndex attribute).
 */
export function meterReservedSnapshot() {
  const root=document.getElementById('meter-adversarial');
  if(!root)return null;
  const slotNames=['meter','meter-label','meter-value','meter-track','meter-indicator'];
  const nodes=[root,...slotNames.slice(1).map(slot=>root.querySelector('[data-slot="'+slot+'"]'))];
  if(nodes.some(node=>!node))return null;
  const [,label,value,track,indicator]=nodes;
  const before=document.getElementById('meter-reserved-before');
  before?.focus({preventScroll:true});
  const focusBefore=document.activeElement===before;
  const parts=['root','label','value','track','indicator'];
  const slots=nodes.map((node,i)=>{
    node.focus({preventScroll:true});
    const part=parts[i];
    return {slot:node.getAttribute('data-slot'),tag:node.tagName,tab:node.tabIndex,
      tabAttr:node.getAttribute('tabindex'),editAttr:node.getAttribute('contenteditable'),
      editable:node.isContentEditable,focused:document.activeElement===node,role:node.getAttribute('role'),
      skin:node.classList.contains(i===0?'arise-meter':'arise-meter__'+part),
      callerClass:node.classList.contains('meter-caller-'+part),caller:node.getAttribute('data-meter-caller')};
  });
  const labelId=root.getAttribute('aria-labelledby');
  return {slots,role:root.getAttribute('role'),now:root.getAttribute('aria-valuenow'),
    min:root.getAttribute('aria-valuemin'),max:root.getAttribute('aria-valuemax'),
    valueText:root.getAttribute('aria-valuetext'),label:label.textContent.trim(),labelId,
    linked:document.getElementById(labelId)===label,labelHidden:label.getAttribute('aria-hidden'),
    value:value.textContent.trim(),valueHidden:value.getAttribute('aria-hidden'),valueChildren:value.childElementCount,
    rootPercent:root.style.getPropertyValue('--meter-value'),callerOpacity:root.style.opacity,
    indicatorDisplay:indicator.style.display,indicatorMaxWidth:indicator.style.maxWidth,
    indicatorHidden:indicator.getAttribute('aria-hidden'),indicatorChildren:indicator.childElementCount,
    indicatorText:indicator.textContent.trim(),inlinePercent:parseFloat(indicator.style.width),
    trackWidth:track.getBoundingClientRect().width,fillWidth:indicator.getBoundingClientRect().width,
    imposters:document.querySelectorAll('[data-meter-imposter]').length,
    interactive:root.querySelectorAll('button,input,select,textarea,a[href],[contenteditable],[role="slider"],[tabindex]').length,
    focusBefore,focusRemains:document.activeElement===before,
    refs:document.getElementById('meter-adversarial-ref-tags')?.textContent};
}

export function assertMeterReservedSnapshot(state) {
  assert.ok(state,'missing packed adversarial Meter');
  assert.deepEqual(state.slots,[
    ['meter','DIV'],['meter-label','SPAN'],['meter-value','SPAN'],['meter-track','DIV'],['meter-indicator','DIV'],
  ].map(([slot,tag],i)=>({slot,tag,tab:-1,tabAttr:null,editAttr:null,editable:false,focused:false,
    role:i===0?'meter':null,skin:true,callerClass:true,caller:['root','label','value','track','indicator'][i]})),
  'fixed nonfocusable, noneditable Meter native parts preserve owned semantics and caller styling/data');
  assert.deepEqual([state.role,state.now,state.min,state.max,state.valueText],['meter','5','0','100','Reserve 5%']);
  assert.deepEqual([state.label,state.labelHidden],['Actual reserve',null]);
  assert.ok(state.labelId&&!state.labelId.includes('forged')&&state.linked,'vendor-linked accessible name was overridden');
  assert.deepEqual([state.rootPercent,state.callerOpacity,state.indicatorDisplay,state.indicatorMaxWidth],
    ['5%','0.9','',''],'owned vendor styles cannot be replaced; valid root inline styles still merge');
  assert.deepEqual([state.value,state.valueHidden,state.valueChildren],['5%','true',0], 'vendor formatted value is not caller content');
  assert.deepEqual([state.indicatorHidden,state.indicatorChildren,state.indicatorText],['true',0,''], 'decorative indicator must be empty');
  assert.equal(state.inlinePercent,5);
  assert.ok(state.trackWidth>0&&Math.abs(state.fillWidth-state.trackWidth*.05)<1.5,'vendor geometry changed');
  assert.equal(state.imposters,0);assert.equal(state.interactive,0);
  assert.equal(state.focusBefore,true,'actual focus precondition');assert.equal(state.focusRemains,true,'native parts stole focus');
  assert.equal(state.refs,'DIV/SPAN/SPAN/DIV/DIV','actual adversarial public native ref hosts');
}

export async function assertMeterReservedBrowser({send,evaluate,poll,health}) {
  await poll('actual packed Meter reserved-prop native host, range and focus boundary',async()=>{
    assertMeterReservedSnapshot(await evaluate('('+meterReservedSnapshot.toString()+')()'));return true;
  },health);
  await evaluate(`(() => {
    const controller=new AbortController(),events=[];
    document.addEventListener('keydown',event=>{
      if(event.key==='Tab')events.push({trusted:event.isTrusted,shift:event.shiftKey,from:event.target.id});
    },{capture:true,signal:controller.signal});
    window.__ariseMeterTabWitness={events,stop:()=>controller.abort()};
  })()`);
  try {
    for(const shift of [false,true]){
      const params={key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9,modifiers:shift?8:0};
      await send('Input.dispatchKeyEvent',{type:'keyDown',...params});
      await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
      const target='meter-reserved-'+(shift?'before':'after');
      assert.equal(await evaluate('document.activeElement?.id'),target,'trusted Tab must skip all Meter hosts');
    }
    assert.deepEqual(await evaluate('window.__ariseMeterTabWitness.events'),[
      {trusted:true,shift:false,from:'meter-reserved-before'},{trusted:true,shift:true,from:'meter-reserved-after'},
    ]);
  } finally {
    await evaluate('window.__ariseMeterTabWitness?.stop(); delete window.__ariseMeterTabWitness');
  }
  const {root: domRoot}=await send('DOM.getDocument',{depth:0});
  for(const [id,name,description] of [
    ['meter-adversarial','Actual reserve',undefined],
    ['meter-external-linked','External reserve','External capacity detail'],
    ['meter-external-direct','Direct reserve','Direct capacity detail'],
  ]){
    const {nodeId}=await send('DOM.querySelector',{nodeId:domRoot.nodeId,selector:'#'+id});
    assert.ok(nodeId,id+' actual native meter');
    const {nodes}=await send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false});
    const [node]=nodes;
    assert.ok(node&&!node.ignored,id+' must be exposed to accessibility');
    assert.equal(node.role?.value,'meter',id+' actual native role');
    assert.equal(node.name?.value,name,id+' actual computed accessible name');
    assert.equal(node.description?.value??'',description??'',id+' actual computed accessible description');
  }
  console.log('PASS: installed Arise Meter rejects alternate hosts, focus/editing and forged semantic/style attributes; caller props, native refs and trusted Tab order preserved');
  console.log('PASS: installed Arise Meter still exposes its internal label and canonical external names/descriptions in the Chromium accessibility tree');
}
