import assert from 'node:assert/strict';
import test from 'node:test';
import { assertCircuitStrip } from '../circuit-board-accordion-browser.mjs';

const white=[255,255,255,255], black=[0,0,0,255], highlight=[5,0,72,204], actual=[55,51,109,255];
const nativeForced={
  sameHost:true,focused:true,active:true,dpr:1,forced:true,
  shape:['none','0px','solid','1px','0px','0px','0px'],focus:['solid','2px','-3px','rgba(5, 0, 72, 0.8)'],
  focusInk:highlight,edge:black,roles:['rgba(5, 0, 72, 0.8)','rgb(0, 0, 0)'],systemInk:[highlight,black],
};
const proof=(kind='focus')=>({kind,before:structuredClone(nativeForced),after:structuredClone(nativeForced),peer:[...white],
  pixels:kind==='focus'?[white,white,actual,actual,white].map(x=>[...x]):[white,white,black,white,white].map(x=>[...x]),label:'original native strip'});

test('PCB native seam is one exact physical role cell and native forced inset focus is two',()=>{
  assert.ok(assertCircuitStrip(proof())>11);
  assert.equal(assertCircuitStrip(proof('seam')),21);
  const ordinary=proof('seam'),peer=[28,28,34,255],edge=[6,169,92,255];
  ordinary.before.forced=ordinary.after.forced=false;
  ordinary.before.edge=ordinary.after.edge=edge;
  ordinary.peer=peer;ordinary.pixels=[peer,peer,edge,peer,peer];
  assert.ok(assertCircuitStrip(ordinary)>5);
});

test('PCB physical oracle rejects shifted, missing, extra, wrong and low-contrast paint and stale native receipts',()=>{
  const mutants=[
    p=>{p.pixels[2]=white},
    p=>{p.pixels[2]=white;p.pixels[1]=actual},
    p=>{p.pixels[4]=actual},
    p=>{p.pixels[3]=[52,48,105,255]},
    p=>{p.pixels[0]=[254,254,254,255]},
    p=>{p.after.sameHost=false},
    p=>{p.before.active=p.after.active=false},
    p=>{p.before.focus[2]=p.after.focus[2]='-1px'},
    p=>{p.before.focusInk=p.after.focusInk=black},
    p=>{p.before.systemInk[0]=p.after.systemInk[0]=[255,255,255,10];p.before.focusInk=p.after.focusInk=[255,255,255,10];},
    p=>{p.before.edge=p.after.edge=[20,20,20,255]},
    p=>{p.peer=[255,255,255,200]},
    p=>{p.pixels[2]=[55,51,109,200]},
  ];
  for(const mutate of mutants){const p=proof();mutate(p);assert.throws(()=>assertCircuitStrip(p),{code:'ERR_ASSERTION'});}
  const low=proof('seam');low.before.forced=low.after.forced=false;low.before.edge=low.after.edge=[80,80,80,255];
  low.peer=[65,65,65,255];low.pixels=[low.peer,low.peer,[80,80,80,255],low.peer,low.peer];
  assert.throws(()=>assertCircuitStrip(low),{code:'ERR_ASSERTION'});
});

import * as diagnostic from '../circuit-board-accordion-browser.mjs';

const lit=[0,255,136,255],seam=[6,169,92,255],quiet=[28,28,34,255];
function clippedPeerFault(){
  const p=proof('seam');Object.assign(p.before,{forced:false,reduced:false,effects:false,width:1440,height:900,rootType:'outline',
    box:[48,400,288,450],buttonBox:[48,400,288,449],iconBox:[260,416,276,432],edge:seam,focusInk:lit});
  p.after=structuredClone(p.before);p.peer=[...lit];p.pixels=[lit,quiet,seam,quiet,quiet].map(x=>[...x]);p.label='bottom seam @1440';
  const coords={peer:[108,446],points:[[108,447],[108,448],[108,449],[108,450],[108,451]]};
  const points=Array.from({length:13},(_,i)=>[108,441+i]);const depth=points.map(([x,y])=>y===446?lit:y>=447&&y<=451?p.pixels[y-447]:quiet).map(x=>[...x]);
  let error;try{assertCircuitStrip(p);}catch(cause){error=cause;}
  assert.ok(error instanceof assert.AssertionError);
  assert.equal(error.message,'bottom seam @1440 real physical contrast 2.290249270813801');
  return {p,coords,points,depth,error};
}

test('PCB actual seam contrast failure reports same original focus peer, native coordinates, and bounded depth without accepting the failure',async()=>{
  const {p,coords,points,depth,error}=clippedPeerFault(),logs=[],reads=[];
  assert.equal(typeof diagnostic.rethrowCircuitSeamContrastFailure,'function','missing failure-only original PCB seam receipt');
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(error,p,coords,{
    readDepth:async requested=>{reads.push(requested);return depth;},reportFailure:line=>logs.push(line)
  }),cause=>cause===error);
  assert.deepEqual(reads,[points]);assert.equal(logs.length,1);
  const prefix='Circuit Accordion original seam contrast failure witness: ';
  assert.ok(logs[0].startsWith(prefix));const r=JSON.parse(logs[0].slice(prefix.length));
  assert.deepEqual(r.before,p.before);assert.deepEqual(r.after,p.after);
  assert.deepEqual(r.role,seam);assert.deepEqual(r.focusRole,lit);assert.equal(r.contrast,2.290249270813801);
  assert.deepEqual(r.peer,{point:coords.peer,pixel:lit});
  assert.deepEqual(r.strip,coords.points.map((point,i)=>({point,pixel:p.pixels[i]})));
  assert.deepEqual(r.depth,points.map((point,i)=>({point,pixel:depth[i]})));
});

test('PCB failure-only depth receipt rejects altered coordinates or state, unrelated failures and fabricated original pixels',async()=>{
  assert.equal(typeof diagnostic.rethrowCircuitSeamContrastFailure,'function','missing failure-only original PCB seam receipt');
  const mutants=[
    f=>{f.error=new Error(f.error.message);},f=>{f.p.before.width=320;},f=>{f.p.before.effects=true;},
    f=>{f.p.before.reduced=true;},f=>{f.p.before.forced=true;},f=>{f.p.after.box[0]++;},
    f=>{f.coords.peer[1]--;},f=>{f.coords.points[0][0]++;},f=>{f.p.pixels[2]=quiet;},
    f=>{f.depth[0][3]=128;},f=>{f.depth[5]=quiet;},f=>{f.depth[8]=lit;},f=>{f.depth.pop();}
  ];
  for(const mutate of mutants){const f=clippedPeerFault(),logs=[];mutate(f);
    await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{
      readDepth:async()=>f.depth,reportFailure:line=>logs.push(line)
    }),cause=>cause===f.error);assert.deepEqual(logs,[]);
  }
  const f=clippedPeerFault();
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{readDepth:async()=>{throw Error('decode failed');}}),cause=>cause===f.error);
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{readDepth:async()=>f.depth,reportFailure:()=>{throw Error('logger failed');}}),cause=>cause===f.error);
});
