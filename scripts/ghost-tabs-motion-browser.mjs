import assert from 'node:assert/strict';

const listSelector='[data-showcase-family="ghost"] [data-showcase-preview] [role="tablist"]';
const effectsSelector='.arise-docs-showcase-controls button[aria-label="Effects"]';
const observation='__ariseGhostTabsMotion';
const ownedProperties=['color','background-color','box-shadow'];
const listProperties=['background-color','border-color'];
const modes={
  on:{effects:true,reduced:false,forced:false},
  off:{effects:false,reduced:false,forced:false},
  reduced:{effects:true,reduced:true,forced:false},
  forced:{effects:true,reduced:false,forced:true},
};
const properties=(value)=>value.split(',').map(s=>s.trim());
const milliseconds=(value)=>value.split(',').map(s=>{
  const unit=s.trim().match(/^([0-9.]+)(ms|s)$/);
  assert.ok(unit,'actual computed transition duration');
  return Number(unit[1])*(unit[2]==='s'?1000:1);
});
const quiet=(node)=>milliseconds(node.duration).every(n=>n===0);
const transition=(node,expected)=>{
  assert.deepEqual(properties(node.property),expected);
  assert.ok(milliseconds(node.duration).every(n=>n===150),'authored 150ms ordinary duration');
};
export function assertGhostTabsMotion(state,{mode,width,selected,focused=true,key,origin,from,changed=false}){
  const preference=modes[mode]; assert.ok(preference,'known native mode');
  assert.ok(state.same&&state.noLeak&&state.relay&&state.path==='/ui/tabs','held native Ghost and unchanged Relay route');
  assert.deepEqual([state.effects,state.reduced,state.forced],[preference.effects,preference.reduced,preference.forced]);
  assert.equal(state.effectsAttribute,String(preference.effects),'native Effects button state');
  assert.deepEqual([state.width,state.dpr],[width,1]);
  assert.ok(state.client>0&&state.page<=state.client+1,'no horizontal document overflow');
  assert.deepEqual([state.root.tag,state.list.tag,state.list.role,state.list.orientation],['DIV','DIV','tablist','horizontal']);
  assert.equal(state.tabs.length,3);assert.equal(state.panels.length,3);
  assert.ok(new Set(state.tabs.map(t=>t.id)).size===3&&new Set(state.panels.map(p=>p.id)).size===3,'unique native linked IDs');
  for(let i=0;i<3;i++){
    const t=state.tabs[i],p=state.panels[i],active=i===selected;
    assert.deepEqual([t.tag,t.type,t.role,t.text,t.selected,t.state,t.disabled],['BUTTON','button','tab','Tab '+(i+1),String(active),active?'active':'inactive',false]);
    assert.ok(t.id&&p.id&&t.controls===p.id&&p.labelledby===t.id,'actual linked native tab and panel');
    assert.deepEqual([p.tag,p.role,p.state,p.hidden,p.visible],['DIV','tabpanel',active?'active':'inactive',!active,active]);
    if(active){assert.equal(p.text,'Content '+(i+1));assert.equal(p.tabIndex,0);}
    assert.ok(t.box.length===4&&t.box[0]>=0&&t.box[2]<=state.client+1&&t.box[2]>t.box[0]&&t.box[3]>t.box[1],'native tab fits horizontal viewport');
    if(focused){assert.equal(t.tabIndex,active?0:-1);assert.equal(t.focus,active);assert.equal(t.focusVisible,active);}
    if(mode==='on')transition(t,ownedProperties);else assert.ok(quiet(t),'quiet native trigger');
  }
  if(mode==='on'){
    transition(state.list,listProperties);
    assert.equal(state.list.timing,'cubic-bezier(0.4, 0, 0.2, 1)');
  }else assert.ok(quiet(state.list),'quiet native list');
  assert.ok(quiet(state.root)&&state.panels.every(quiet),'no generated root/panel transition');
  assert.ok(!state.overflow,'complete bounded event observation');
  if(key){
    assert.deepEqual(state.keys,[{key,owner:origin,trusted:true}],'actual single captured trusted native keydown');
    assert.ok(!state.pending,'native transitions settled');
    if(mode==='on') {
      const events=state.events;
      assert.ok((!changed||events.length>0)&&events.length<=12,'actual native finite state-color/background/shadow transition');
      assert.ok(events.every(e=>['transitionrun','transitionend'].includes(e.type)&&e.trusted&&e.pseudo===''&&[from,selected].includes(e.owner)&&ownedProperties.includes(e.property)),'only authored native selection motion');
      const runs=events.filter(e=>e.type==='transitionrun'),ends=events.filter(e=>e.type==='transitionend');
      const token=e=>e.owner+':'+e.property;
      assert.ok((!changed||runs.length>=1)&&new Set(runs.map(token)).size===runs.length);
      assert.deepEqual(ends.map(token).sort(),runs.map(token).sort(),'each actual transition ends on the same native trigger/property');
      assert.ok(runs.every(e=>e.elapsed===0)&&ends.every(e=>Math.abs(e.elapsed-.15)<.001),'actual authored transition elapsed time');
      if(changed)assert.ok(runs.some(e=>e.owner===selected||e.owner===from),'native selected state owns a transition');
    }else assert.deepEqual(state.events,[],'no library transition under explicit Off or native media preference');
  }
  return {mode,width,selected,events:state.events.length};
}

const finiteTransitionError='actual native finite state-color/background/shadow transition';

// Serialize only the small, already-read native snapshot. The original
// event buffers are bounded at 64; retain their exact order and counts.
function ghostTabsFailureSnapshot(s){
  if(!s||s.tabs.length!==3||s.panels.length!==3||s.keys.length>64||s.events.length>64)throw Error('unavailable bounded original Ghost snapshot');
  const scalar=v=>{
    if(v===null||v===undefined||typeof v==='boolean')return v??null;
    if(typeof v==='number'&&Number.isFinite(v))return v;
    if(typeof v==='string'&&v.length<=512)return v;
    throw Error('unavailable original Ghost snapshot field');
  };
  const fields=(row,names)=>Object.fromEntries(names.map(name=>[name,scalar(row[name])]));
  const style=['property','duration','timing','delay','color','background','shadow'];
  const tabFields=['tag','type','role','text','selected','state','disabled','id','controls','tabIndex','focus','focusVisible',...style];
  return {...fields(s,['same','noLeak','relay','path','effects','effectsAttribute','reduced','forced','width','dpr','client','page','pending','overflow']),
    eventCount:s.events.length,keyCount:s.keys.length,root:fields(s.root,['tag',...style]),
    list:fields(s.list,['tag','role','orientation',...style]),
    tabs:s.tabs.map(t=>({...fields(t,tabFields),box:t.box.length===4?t.box.map(scalar):null})),
    panels:s.panels.map(p=>fields(p,['tag','role','state','hidden','visible','id','labelledby','text','tabIndex',...style])),
    keys:s.keys.map(k=>fields(k,['key','owner','trusted'])),
    events:s.events.map(e=>fields(e,['type','owner','property','trusted','pseudo','elapsed']))};
}

// This is the original poll and assertion, with no additional read or retry.
// Retain the exact last existing snapshot only for the measured timeout.
export async function checkGhostTabsMotionWithDiagnostic({poll,read,settings,before,emit=console.error}){
  const {mode,width,selected,focused=true,key,origin,from,changed=false}=settings;
  const expected={mode,width,selected,focused,key,origin,from,changed};
  const label='native Ghost Tabs '+mode+' '+width+' '+(key??'state')+' selected '+selected;
  let last=null,lastFailure=null;
  try{
    return await poll(label,async()=>{
      last=null;lastFailure=null;
      const s=await read();last=s;
      try{assertGhostTabsMotion(s,expected);}catch(error){lastFailure=error;throw error;}
      return s;
    });
  }catch(original){
    try{
      if(mode==='on'&&changed&&last&&lastFailure?.code==='ERR_ASSERTION'&&lastFailure.message===finiteTransitionError&&
        original.message.startsWith('Timed out: '+label+' (')&&original.message.includes(finiteTransitionError)){
        emit('Ghost Tabs original finite transition timeout '+JSON.stringify({settings:expected,before:before?ghostTabsFailureSnapshot(before):null,after:ghostTabsFailureSnapshot(last)}));
      }
    }catch{}
    throw original;
  }
}

function observeGhostTabs(selector,effects,token){
  if(window[token])throw Error('Previous Ghost Tabs observer still held');
  const matches=[...document.querySelectorAll(selector)],list=matches[0],root=list?.parentElement;
  const tile=list?.closest('[data-showcase-family="ghost"]');
  const previous=tile?.previousElementSibling?.querySelector('[role="tabpanel"]:not([hidden])');
  const tabs=list&&[...list.querySelectorAll('[role="tab"]')];
  const panels=root&&[...root.querySelectorAll(':scope > [role="tabpanel"]')];
  const effect=document.querySelector(effects);
  if(matches.length!==1||!root||!tile||!previous||tabs.length!==3||panels.length!==3||!effect)throw Error('Missing original native Ghost Tabs/preceding panel');
  let keys=[],events=[],overflow=false;
  const push=(buffer,event)=>{if(buffer.length<64)buffer.push(event);else overflow=true;};
  const onKey=e=>{
    const owner=e.target===previous?'previous':tabs.indexOf(e.target);
    if(owner==='previous'||owner>=0)push(keys,{key:e.key,owner,trusted:e.isTrusted});
  };
  const onTransition=e=>{
    const owner=tabs.indexOf(e.target);
    if(owner>=0)push(events,{type:e.type,owner,property:e.propertyName,trusted:e.isTrusted,pseudo:e.pseudoElement,elapsed:e.elapsedTime});
  };
  document.addEventListener('keydown',onKey,true);
  for(const kind of ['transitionrun','transitionend','transitioncancel'])root.addEventListener(kind,onTransition,true);
  const style=(node,paint=false)=>{const s=getComputedStyle(node);return {property:s.transitionProperty,duration:s.transitionDuration,timing:s.transitionTimingFunction,
    ...(paint?{delay:s.transitionDelay,color:s.color,background:s.backgroundColor,shadow:s.boxShadow}:{})};};
  const box=node=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const attr=(node,key)=>node.getAttribute(key);
  const snapshot=()=>({
    same:document.querySelectorAll(selector).length===1&&document.querySelector(selector)===list&&list.querySelectorAll('[role="tab"]').length===3&&root.querySelectorAll(':scope > [role="tabpanel"]').length===3&&list.parentElement===root&&tile.contains(root)&&root.isConnected&&
      tabs.every((n,i)=>n===list.querySelectorAll('[role="tab"]')[i]&&n.isConnected)&&
      panels.every((n,i)=>n===root.querySelectorAll(':scope > [role="tabpanel"]')[i]&&n.isConnected)&&document.querySelector(effects)===effect,
    noLeak:[root,list,...tabs,...panels].every(n=>!n.hasAttribute('effects')),
    relay:!!document.querySelector('#relay-channels-lab [role="tablist"]'),
    path:location.pathname,effects:effect.getAttribute('aria-pressed')==='true',effectsAttribute:effect.getAttribute('aria-pressed'),
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,forced:matchMedia('(forced-colors: active)').matches,
    width:innerWidth,dpr:devicePixelRatio,client:document.documentElement.clientWidth,page:document.documentElement.scrollWidth,
    root:{tag:root.tagName,...style(root)},
    list:{tag:list.tagName,role:attr(list,'role'),orientation:attr(list,'aria-orientation'),...style(list)},
    tabs:tabs.map(n=>({tag:n.tagName,type:n.type,role:attr(n,'role'),text:n.textContent.trim(),selected:attr(n,'aria-selected'),
      state:attr(n,'data-state'),disabled:n.disabled,id:n.id,controls:attr(n,'aria-controls'),box:box(n),tabIndex:n.tabIndex,
      focus:document.activeElement===n,focusVisible:n.matches(':focus-visible'),...style(n,true)})),
    panels:panels.map(n=>({tag:n.tagName,role:attr(n,'role'),state:attr(n,'data-state'),hidden:n.hidden,visible:n.getClientRects().length>0,
      id:n.id,labelledby:attr(n,'aria-labelledby'),tabIndex:n.tabIndex,text:n.textContent.trim(),...style(n)})),
    keys:[...keys],events:[...events],overflow,
    pending:[list,...tabs].some(n=>n.getAnimations().some(a=>a instanceof CSSTransition&&(a.pending||a.playState==='running'))),
  });
  window[token]={
    snapshot,reset(){keys=[];events=[];overflow=false;},
    enter(){
      if(!previous.isConnected||previous.hidden||previous.tabIndex!==0||previous.getAttribute('role')!=='tabpanel')throw Error('Missing actual preceding native tabpanel');
      previous.focus();if(document.activeElement!==previous)throw Error('Native preceding tabpanel did not receive preparation focus');
    },
    show(){list.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});},
    stop(){document.removeEventListener('keydown',onKey,true);for(const kind of ['transitionrun','transitionend','transitioncancel'])root.removeEventListener(kind,onTransition,true);}
  };
}

export async function assertGalleryGhostTabsMotion({send,evaluate,poll,settle,viewport,setMedia,click,tab}){
  const expr='window['+JSON.stringify(observation)+']';
  const read=()=>evaluate(expr+'.snapshot()');
  const invoke=method=>evaluate(expr+'.'+method+'()');
  let lastAccepted=null;
  const check=async settings=>{
    const s=await checkGhostTabsMotionWithDiagnostic({poll,read,settings,before:lastAccepted});
    lastAccepted=s;return s;
  };
  const idle=()=>poll('original native Ghost Tab transitions idle',async()=>!(await read()).pending);
  const key=async name=>{
    const code=name==='ArrowRight'?39:37,args={key:name,code:name,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...args});await send('Input.dispatchKeyEvent',{type:'keyUp',...args});
  };
  const enter=async (mode,width,selected)=>{
    await invoke('enter');await invoke('show');await settle();await idle();await invoke('reset');await tab();
    return check({mode,width,selected,key:'Tab',origin:'previous'});
  };
  const advance=async (mode,width,from,selected)=>{
    await idle();await invoke('reset');const name=selected>from?'ArrowRight':'ArrowLeft';await key(name);await settle();
    const s=await check({mode,width,selected,key:name,origin:from,from,changed:true});
    const proof=assertGhostTabsMotion(s,{mode,width,selected,key:name,origin:from,from,changed:true});
    console.log('Ghost Tabs '+proof.width+'px '+proof.mode+' native linked selection '+(proof.selected+1)+' transition events '+proof.events);
    return s;
  };
  let observed=false,failed=false;
  try{
    await poll('original Ghost Tabs native preview after Relay',()=>evaluate('document.querySelectorAll('+JSON.stringify(listSelector)+').length===1 && !!document.querySelector("#relay-channels-lab [role=tablist]")'));
    await evaluate('('+observeGhostTabs.toString()+')('+[listSelector,effectsSelector,observation].map(JSON.stringify).join(',')+')');
    observed=true;
    await check({mode:'off',width:1440,selected:0,focused:false});
    await enter('off',1440,0);
    await advance('off',1440,0,1);
    await click(effectsSelector);await settle();await idle();
    await enter('on',1440,1);
    await advance('on',1440,1,2);
    await viewport(320);await invoke('show');await settle();
    await advance('on',320,2,1);
    await setMedia(false,true);await settle();
    await advance('reduced',320,1,0);
    await setMedia(true,false);await settle();
    await advance('forced',320,0,1);
    await setMedia(false,false);await settle();await idle();
    await click(effectsSelector);await settle();await idle();
    await enter('off',320,1);
    await advance('off',320,1,0);
  }catch(error){failed=true;throw error;}
  finally{
    const actions=[
      async()=>{if(observed){const s=await read();if(s.effects)await click(effectsSelector);}},
      async()=>{if(observed)await evaluate(expr+'.stop(); delete '+expr+';');},
      ()=>setMedia(false,false),()=>viewport(1440),
    ];
    let cleanup;for(const action of actions){try{await action();}catch(error){cleanup??=error;}}
    if(cleanup&&!failed)throw cleanup;
    if(failed&&cleanup){try{console.error('Ghost Tabs cleanup failure (original preserved)',String(cleanup));}catch{}}
  }
}
