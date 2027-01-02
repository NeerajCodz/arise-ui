import assert from 'node:assert/strict';
import test from 'node:test';
import { assertHoloDialogClosePaint } from '../holo-dialog-close-browser.mjs';
import * as close from '../holo-dialog-close-browser.mjs';

const sample=(ink,back)=>({actual:ink,peer:back,gap:back,peerGap:back,outside:back,peerOutside:back});
const frame=(ink,back)=>Array.from({length:4},()=>Array.from({length:3},()=>sample([...ink],[...back])));
test('Holo dialog close pixel oracle rejects invisible, flooded, wrong-role or under-contrast paint on any independent edge',()=>{
 const role=[226,232,240,255], back=[30,41,59], good=frame(role.slice(0,3),back);
 assert(assertHoloDialogClosePaint(good,role,'normal').every(n=>n>11));
 const mutations=[
   e=>e.pop(),
   e=>e[0].pop(),
   e=>{e[2][1].actual=[...back]},
   e=>{e[3][0].actual=[255,255,255]},
   e=>{e[0][0].gap=[...role.slice(0,3)]},
   e=>{e[0][1].outside=[]},
   e=>{e[1][0].actual=[...role.slice(0,3)];e[1][0].peer=[...role.slice(0,3)];},
 ];
 for(const mutate of mutations){const bad=structuredClone(good);mutate(bad);assert.throws(()=>assertHoloDialogClosePaint(bad,role,'adversary'));}
 const forced=[5,0,72,204], white=[255,255,255], expected=[55,51,109], valid=frame(expected,white);
 assert(assertHoloDialogClosePaint(valid,forced,'forced system alpha').every(n=>n>10));
 const wrong=structuredClone(valid);wrong[1][0].actual=forced.slice(0,3);
 assert.throws(()=>assertHoloDialogClosePaint(wrong,forced,'uncomposited role'));
 const faint=[0,0,0,10], low=[245,245,245];
 assert.throws(()=>assertHoloDialogClosePaint(frame(low,white),faint,'exact but inadequate contrast'));
});

const expectedCase={variant:'default',role:'#e2e8f0',forced:false,reduced:false};
const identity=phase=>({trigger:true,modal:true,close:true,backdrop:true,portal:true,
 previousDisconnected:phase==='keyboard'?true:null,distinct:phase==='keyboard'?true:null});
const state=(phase,width=1440)=>({
 phase,identity:identity(phase),tag:'BUTTON',type:'button',name:'Close',closeCount:1,
 active:true,visible:phase==='keyboard',forced:false,reduced:false,variant:'default',
 scoped:'#e2e8f0',role:'#e2e8f0',resolved:[226,232,240,255],paint:[226,232,240,255],
 style:phase==='keyboard'?'solid':'none',stroke:phase==='keyboard'?2:0,offset:2,
 opacity:phase==='keyboard'?1:.7,transition:phase==='keyboard'?'none':'opacity',
 box:[100,100,116,116],modal:[50,50,300,300],viewport:[width,900],dpr:1,finite:false,
});
test('Holo Close capture requires requested viewport and same actual held native incarnation before and after both original PNGs',()=>{
 assert.equal(typeof close.assertHoloCloseCaptureState,'function');
 for(const phase of ['pointer','keyboard']){
   const width=phase==='pointer'?1440:320,before=state(phase,width),after=structuredClone(before);
   assert.doesNotThrow(()=>close.assertHoloCloseCaptureState(before,after,width,phase,expectedCase));
   for(const mutate of [
     s=>s.viewport[0]=width===1440?320:1440,s=>s.dpr=2,s=>s.identity.trigger=false,
     s=>s.identity.modal=false,s=>s.identity.close=false,s=>s.identity.backdrop=false,
     s=>s.identity.portal=false,s=>s.active=false,s=>s.visible=!s.visible,
     s=>s.role='#000000',s=>s.scoped='#000000',s=>s.forced=true,s=>s.reduced=true,s=>s.finite=true,
     s=>s.phase=phase==='keyboard'?'pointer':'keyboard',
   ]){const bad=structuredClone(after);mutate(bad);assert.throws(()=>close.assertHoloCloseCaptureState(before,bad,width,phase,expectedCase));}
   for(const mutate of [s=>s.box[0]++,s=>s.modal[1]++,s=>s.paint[0]--,s=>s.opacity=.4,s=>s.transition='all']){
     const bad=structuredClone(after);mutate(bad);assert.throws(()=>close.assertHoloCloseCaptureState(before,bad,width,phase,expectedCase));
   }
   if(phase==='keyboard')for(const key of ['previousDisconnected','distinct']){
     const bad=structuredClone(before);bad.identity[key]=false;
     assert.throws(()=>close.assertHoloCloseCaptureState(bad,structuredClone(bad),width,phase,expectedCase));
   }
 }
 const wrongWidth=state('pointer',320);
 assert.throws(()=>close.assertHoloCloseCaptureState(wrongWidth,structuredClone(wrongWidth),1440,'pointer',expectedCase));
});
test('Holo Close dismissal requires actual portal, backdrop and Close disconnection and the original trigger',()=>{
 assert.equal(typeof close.assertHoloCloseClosedIdentity,'function');
 for(const phase of ['pointer','keyboard']){
   const good={phase,trigger:true,modal:true,close:true,backdrop:true,previousDisconnected:phase==='keyboard'?true:null};
   assert.doesNotThrow(()=>close.assertHoloCloseClosedIdentity(good,phase));
   for(const key of ['trigger','modal','close','backdrop',...(phase==='keyboard'?['previousDisconnected']:[])]){
     const bad={...good,[key]:false};assert.throws(()=>close.assertHoloCloseClosedIdentity(bad,phase));
   }
 }
});
test('Holo Close cleanup preserves an original failure even when every restore and logger fail, but surfaces standalone cleanup failure',async()=>{
 assert.equal(typeof close.cleanupHoloCloseWitness,'function');
 const primary=new Error('original browser assertion'),cleanup=new Error('media cleanup'),other=new Error('viewport cleanup');
 const calls=[];
 const step=(name,error)=>async()=>{calls.push(name);if(error)throw error;};
 const run=async()=>{let failed=false;try{throw primary;}catch(error){failed=true;throw error;}
   finally{await close.cleanupHoloCloseWitness(failed,[step('delete'),step('media',cleanup),step('viewport',other)],()=>{calls.push('log');throw Error('log failed');});}};
 await assert.rejects(run(),error=>error===primary);
 assert.deepEqual(calls,['delete','media','viewport','log']);
 calls.length=0;
 await assert.rejects(close.cleanupHoloCloseWitness(false,[step('delete'),step('media',cleanup),step('viewport',other)],()=>calls.push('log')),error=>error===cleanup);
 assert.deepEqual(calls,['delete','media','viewport']);
});

test('Holo first pointer-open diagnostics are failure-only and preserve the single original click/open error',async()=>{
 assert.equal(typeof close.observeHoloPointerOpen,'function');
 const primary=new Error('Timed out: Holo first native modal');
 const calls=[],logs=[];
 const step=(name,result,error)=>async()=>{calls.push(name);if(error)throw error;return result;};
 const success=await close.observeHoloPointerOpen({
   begin:step('before'),click:step('click'),afterClick:step('after'),opened:step('open','native state'),
   describe:step('describe',{shouldNotPrint:true}),stop:step('stop'),log:value=>logs.push(value),
 });
 assert.equal(success,'native state');assert.deepEqual(calls,['before','click','after','open','stop']);assert.deepEqual(logs,[]);
 calls.length=0;
 const receipt={same:true,before:{type:'button',expanded:'false'},after:{expanded:'false'},events:[{type:'click',trusted:true,finalDefaultPrevented:false}],overlay:{open:0},ready:{familyCount:21}};
 await assert.rejects(close.observeHoloPointerOpen({
   begin:step('before'),click:step('click'),afterClick:step('after'),opened:step('open',null,primary),
   describe:step('describe',receipt),stop:step('stop'),log:value=>{calls.push('log');logs.push(value);},
 }),error=>error===primary);
 assert.deepEqual(calls,['before','click','after','open','describe','log','stop']);
 assert.equal(logs.length,1);assert.match(logs[0],/Holo first pointer-open diagnostic/);
 assert(logs[0].includes(JSON.stringify(receipt)));
 calls.length=0;logs.length=0;
 const failure=name=>step(name,null,new Error(name+' diagnostic failure'));
 await assert.rejects(close.observeHoloPointerOpen({
   begin:step('before'),click:step('click'),afterClick:failure('after'),opened:step('open',null,primary),
   describe:failure('describe'),stop:failure('stop'),log:async()=>{calls.push('log');throw new Error('log rejected');},
 }),error=>error===primary);
 assert.deepEqual(calls,['before','click','after','open','describe','log','stop']);
 calls.length=0;
 const clickError=new Error('Control obscured');
 await assert.rejects(close.observeHoloPointerOpen({
   begin:step('before'),click:step('click',null,clickError),afterClick:step('after'),opened:step('open'),
   describe:step('describe'),stop:step('stop'),log:()=>calls.push('log'),
 }),error=>error===clickError);
 assert.deepEqual(calls,['before','click','describe','log','stop']);
});

test('Holo pointer observer must prove stale native controller disposal before rearming; failed cleanup never loses its receipt handle',()=>{
 assert.equal(typeof close.stopHoloPointerDiagnostic,'function');
 const key='__ariseHoloPointerDiagnostic',scope={},controller=new AbortController();
 const receipt={stop:()=>{controller.abort();return controller.signal.aborted;}};
 scope[key]=receipt;
 assert.equal(close.stopHoloPointerDiagnostic(scope),true);
 assert.equal(controller.signal.aborted,true);assert.equal(Object.hasOwn(scope,key),false);
 assert.equal(close.stopHoloPointerDiagnostic(scope),true);
 const failure=new Error('stale controller stop failed');
 const stale={stop:()=>{throw failure;}};scope[key]=stale;
 assert.throws(()=>close.stopHoloPointerDiagnostic(scope),error=>error===failure);
 assert.strictEqual(scope[key],stale);
 const unverified={stop:()=>false};scope[key]=unverified;
 assert.throws(()=>close.stopHoloPointerDiagnostic(scope),/not aborted/);
 assert.strictEqual(scope[key],unverified);
 const next={stop:()=>true};const replaced={stop:()=>{scope[key]=next;return true;}};
 scope[key]=replaced;
 assert.throws(()=>close.stopHoloPointerDiagnostic(scope),/receipt changed/);
 assert.strictEqual(scope[key],next);
 const fixed={};Object.defineProperty(fixed,key,{value:receipt,configurable:false});
 assert.throws(()=>close.stopHoloPointerDiagnostic(fixed));
 assert.strictEqual(fixed[key],receipt);
});
test('failed stale preflight leaves diagnostics unavailable without reading stale records or retrying original pointer action',async()=>{
 const primary=new Error('Timed out: Holo first native modal'),stale=new Error('previous controller did not abort');
 const calls=[],logs=[];
 const step=(name,result,error)=>async()=>{calls.push(name);if(error)throw error;return result;};
 await assert.rejects(close.observeHoloPointerOpen({
   begin:step('before',null,stale),click:step('click'),afterClick:step('stale-after','bad stale receipt'),
   opened:step('open',null,primary),describe:step('stale-describe','bad stale receipt'),
   stop:step('stop'),log:value=>{calls.push('log');logs.push(value);},
 }),error=>error===primary);
 assert.deepEqual(calls,['before','click','open','log','stop']);
 assert.equal(logs.length,1);assert.match(logs[0],/previous controller did not abort/);
 assert.match(logs[0],/"diagnosticAvailable":false/);
 assert.match(logs[0],/"after":null/);assert.match(logs[0],/"receipt":null/);
 assert.doesNotMatch(logs[0],/bad stale receipt/);
 calls.length=0;logs.length=0;
 assert.equal(await close.observeHoloPointerOpen({
   begin:step('before',null,stale),click:step('click'),afterClick:step('stale-after'),opened:step('open','native state'),
   describe:step('stale-describe'),stop:step('stop'),log:value=>logs.push(value),
 }),'native state');
 assert.deepEqual(calls,['before','click','open','stop']);assert.deepEqual(logs,[]);
});

test('Holo trusted native CDP activation emits exactly one text-bearing Enter or Space down and unchanged keyup; Escape remains unchanged',async()=>{
 assert.equal(typeof close.dispatchHoloNativeKey,'function');
 for(const [key,code,n,text] of [['Enter','Enter',13,'\r'],[' ','Space',32,' '],['Escape','Escape',27,null]]){
   const calls=[];
   await close.dispatchHoloNativeKey(async(method,args)=>calls.push([method,args]),key,code,n);
   const common={key,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
   assert.deepEqual(calls,[
     ['Input.dispatchKeyEvent',{type:'keyDown',...common,...(text===null?{}:{text,unmodifiedText:text})}],
     ['Input.dispatchKeyEvent',{type:'keyUp',...common}],
   ]);
 }
 const primary=new Error('native dispatch failed'),calls=[];
 await assert.rejects(close.dispatchHoloNativeKey(async(method,args)=>{calls.push([method,args]);throw primary;},'Enter','Enter',13),error=>error===primary);
 assert.equal(calls.length,1,'no retry or synthetic click on native dispatch failure');
});
test('Holo keyboard reopen trace preserves one actual key action, original open and primary error; successful native opening records the passive trigger trace',async()=>{
 assert.equal(typeof close.observeHoloKeyboardOpen,'function');
 const primary=new Error('Timed out: Holo first native modal'),stale=new Error('previous controller did not abort');
 const calls=[],logs=[];
 const step=(name,result,error)=>async()=>{calls.push(name);if(error)throw error;return result;};
 const receipt={trigger:{before:{sameHeld:true},current:{sameHeld:true},events:[{type:'keypress',trusted:true}]},overlay:{open:1}};
 const props={begin:step('before',{same:true}),key:step('key'),afterKey:step('after'),opened:step('open','native state'),
   describe:step('describe',receipt),stop:step('stop'),log:value=>{calls.push('log');logs.push(value);}};
 assert.equal(await close.observeHoloKeyboardOpen(props),'native state');
 assert.deepEqual(calls,['before','key','after','open','describe','log','stop']);
 assert.equal(logs.length,1);assert.match(logs[0],/Holo keyboard-open diagnostic/);assert(logs[0].includes(JSON.stringify(receipt)));
 calls.length=0;logs.length=0;
 await assert.rejects(close.observeHoloKeyboardOpen({...props,opened:step('open',null,primary),describe:step('describe',receipt)}),error=>error===primary);
 assert.deepEqual(calls,['before','key','after','open','describe','log','stop']);assert.match(logs[0],/Timed out: Holo first native modal/);
 calls.length=0;logs.length=0;
 await assert.rejects(close.observeHoloKeyboardOpen({...props,begin:step('before',null,stale),afterKey:step('stale-after'),
   opened:step('open',null,primary),describe:step('stale-describe'),stop:step('stop',null,stale)}),error=>error===primary);
 assert.deepEqual(calls,['before','key','open','log','stop']);assert.match(logs[0],/"diagnosticAvailable":false/);
 assert.doesNotMatch(logs[0],/stale-describe/);
 calls.length=0;logs.length=0;
 const keyFailure=new Error('native dispatch failed');
 await assert.rejects(close.observeHoloKeyboardOpen({...props,key:step('key',null,keyFailure),describe:step('describe',null,stale),
   stop:step('stop',null,stale),log:async()=>{calls.push('log');throw Error('logger failed');}}),error=>error===keyFailure);
 assert.deepEqual(calls,['before','key','describe','log','stop']);
 calls.length=0;
 assert.equal(await close.observeHoloKeyboardOpen({...props,describe:step('describe',null,stale),stop:step('stop',null,stale),
   log:async()=>{calls.push('log');throw Error('logger failed');}}),'native state');
 assert.deepEqual(calls,['before','key','after','open','describe','log','stop']);
});
test('Holo keyboard receipt only recognizes a trusted original native Enter/keypress/click trigger and actual linked open dialog, not stale, scripted or unrelated activation',()=>{
 assert.equal(typeof close.holoKeyboardActivationTraced,'function');
 const before={sameHeld:true,heldConnected:true,active:true,held:{tag:'BUTTON',nativeType:'button',expanded:'false',state:'closed',controlsId:'dialog-id'}};
 const current={sameHeld:true,heldConnected:true,held:{tag:'BUTTON',nativeType:'button',expanded:'true',state:'open',controlsId:'dialog-id'},
   controlledConnected:true,controlled:{id:'dialog-id',role:'dialog'}};
 const held={trusted:true,heldSame:true,targetWithinHeld:true,pathIncludesHeld:true,targetIsHeld:true,targetWithinControlledModal:false};
 const events=[
   {...held,type:'keydown',key:'Enter',code:'Enter',repeat:false,charCode:0},
   {...held,type:'keypress',key:'Enter',code:'Enter',repeat:false,charCode:13},
   {...held,type:'click',key:null,code:null,detail:0,charCode:null},
   {...held,type:'keyup',key:'Enter',code:'Enter',repeat:false,charCode:0,targetWithinHeld:false,pathIncludesHeld:false,targetIsHeld:false,targetWithinControlledModal:true},
 ];
 const receipt={trigger:{before,current,events,dropped:0}};
 assert.equal(close.holoKeyboardActivationTraced(receipt),true);
 assert.equal(close.holoKeyboardActivationTraced({...receipt,trigger:{...receipt.trigger,events:[...events.slice(0,3),{...events[3],targetWithinHeld:true,pathIncludesHeld:true,targetIsHeld:true,targetWithinControlledModal:false}]}}),true);
 for(const mutate of [
   x=>x.trigger.before.active=false,x=>x.trigger.before.held.nativeType='submit',x=>x.trigger.before.held.expanded='true',
   x=>x.trigger.current.sameHeld=false,x=>x.trigger.current.held.controlsId='different',x=>x.trigger.current.controlledConnected=false,
   x=>x.trigger.current.controlled.role='alertdialog',x=>x.trigger.events[0].trusted=false,x=>x.trigger.events[1].key=' ',
   x=>x.trigger.events[1].targetIsHeld=false,x=>x.trigger.events[2].detail=1,x=>x.trigger.events[2].trusted=false,
   x=>x.trigger.events[3].targetWithinControlledModal=false,x=>x.trigger.events.pop(),x=>x.trigger.events.push(events[0]),x=>x.trigger.dropped=1,
 ]){const bad=structuredClone(receipt);mutate(bad);assert.equal(close.holoKeyboardActivationTraced(bad),false);}
 assert.equal(close.holoKeyboardActivationTraced(null),false);
});

test('independent Holo native CR proof rejects wrong or reordered trusted activation despite linked current state',()=>{
 const before={sameHeld:true,heldConnected:true,active:true,held:{tag:'BUTTON',nativeType:'button',expanded:'false',state:'closed',controlsId:'dialog-id'}};
 const current={sameHeld:true,heldConnected:true,held:{tag:'BUTTON',nativeType:'button',expanded:'true',state:'open',controlsId:'dialog-id'},controlledConnected:true,controlled:{id:'dialog-id',role:'dialog'}};
 const held={trusted:true,heldSame:true,targetWithinHeld:true,pathIncludesHeld:true,targetIsHeld:true,targetWithinControlledModal:false};
 const events=[
   {...held,type:'keydown',key:'Enter',code:'Enter',repeat:false,charCode:0},
   {...held,type:'keypress',key:'Enter',code:'Enter',repeat:false,charCode:13},
   {...held,type:'click',key:null,code:null,detail:0,charCode:null},
   {...held,type:'keyup',key:'Enter',code:'Enter',repeat:false,charCode:0,targetWithinHeld:false,pathIncludesHeld:false,targetIsHeld:false,targetWithinControlledModal:true},
 ];
 const receipt={trigger:{before,current,events,dropped:0}};
 assert.equal(close.holoKeyboardActivationTraced(receipt),true);
 const badChar=structuredClone(receipt);badChar.trigger.events[1].charCode=32;
 const badOrder=structuredClone(receipt);badOrder.trigger.events=[...events.slice(0,2),events[3],events[2]];
 const badEarlyUp=structuredClone(receipt);badEarlyUp.trigger.events=[events[0],events[3],events[1],events[2]];
 const got=[badChar,badOrder,badEarlyUp].map(x=>close.holoKeyboardActivationTraced(x));
 assert.deepEqual(got,[false,false,false],'wrong CR and wrong chronological Enter trace cannot prove trusted activation');
});
