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
