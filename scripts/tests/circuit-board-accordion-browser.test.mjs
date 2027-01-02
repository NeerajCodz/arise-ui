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
  pixels:kind==='focus'?[white,white,actual,actual,white].map(x=>[...x]):[white,black,white,white,white].map(x=>[...x]),label:'original native strip'});

test('PCB native seam is one exact physical role cell and native forced inset focus is two',()=>{
  assert.ok(assertCircuitStrip(proof())>11);
  assert.equal(assertCircuitStrip(proof('seam')),21);
  const ordinary=proof('seam'),peer=[28,28,34,255],edge=[6,169,92,255];
  ordinary.before.forced=ordinary.after.forced=false;
  ordinary.before.edge=ordinary.after.edge=edge;
  ordinary.peer=peer;ordinary.pixels=[peer,edge,peer,peer,peer];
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
  low.peer=[65,65,65,255];low.pixels=[low.peer,[80,80,80,255],low.peer,low.peer,low.peer];
  assert.throws(()=>assertCircuitStrip(low),{code:'ERR_ASSERTION'});
});

import * as diagnostic from '../circuit-board-accordion-browser.mjs';

const lit=[0,255,136,255],seam=[6,169,92,255],quiet=[28,28,34,255];
// Synthetic future exterior-peer failure: not a mounted PCB receipt.
function exteriorPeerFault(){
  const p=proof('seam');Object.assign(p.before,{forced:false,reduced:false,effects:false,width:1440,height:900,rootType:'outline',
    box:[48,400,288,450],buttonBox:[48,400,288,449],iconBox:[260,416,276,432],edge:seam,focusInk:lit});
  p.after=structuredClone(p.before);p.peer=[...lit];p.pixels=[quiet,seam,quiet,quiet,quiet].map(x=>[...x]);p.label='bottom seam @1440';
  const coords={peer:[108,453],points:[[108,448],[108,449],[108,450],[108,451],[108,452]]};
  const points=Array.from({length:13},(_,i)=>[108,441+i]);const depth=points.map(([x,y])=>y===453?lit:y>=448&&y<=452?p.pixels[y-448]:quiet).map(x=>[...x]);
  let error;try{assertCircuitStrip(p);}catch(cause){error=cause;}
  assert.ok(error instanceof assert.AssertionError);
  assert.equal(error.message,'bottom seam @1440 real physical contrast 2.290249270813801');
  return {p,coords,points,depth,error};
}

test('PCB seam contrast failure reports the same exterior peer, native coordinates, and bounded depth without accepting the failure',async()=>{
  const {p,coords,points,depth,error}=exteriorPeerFault(),logs=[],reads=[];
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
    f=>{f.coords.peer[1]--;},f=>{f.coords.points[0][0]++;},f=>{f.p.pixels[1]=quiet;},
    f=>{f.depth[0][3]=128;},f=>{f.depth[12]=quiet;},f=>{f.depth[8]=lit;},f=>{f.depth.pop();}
  ];
  for(const mutate of mutants){const f=exteriorPeerFault(),logs=[];mutate(f);
    await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{
      readDepth:async()=>f.depth,reportFailure:line=>logs.push(line)
    }),cause=>cause===f.error);assert.deepEqual(logs,[]);
  }
  const f=exteriorPeerFault();
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{readDepth:async()=>{throw Error('decode failed');}}),cause=>cause===f.error);
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{readDepth:async()=>f.depth,reportFailure:()=>{throw Error('logger failed');}}),cause=>cause===f.error);
});


// Measured on the original normal PR 119 PNG (run 53242941211,
// job 164882228352), first 1440px closed Effects-off native item.
// No second physical capture or inference about the other sample is implied.
const mountedSeamReceipt={"label":"bottom seam @1440","before":{"sameHost":true,"focused":true,"active":true,"forced":false,"reduced":false,"effects":false,"dpr":1,"width":1440,"height":900,"rootType":"outline","box":[982,420,1345,477],"buttonBox":[982,420,1345,476],"iconBox":[1329,440,1345,456],"refs":["DIV","BUTTON","DIV"],"ids":["radix-_r_99_","radix-_r_9a_","radix-_r_9a_","radix-_r_99_"],"state":["closed","closed","false","closed",true,false,true],"shape":["none","0px","solid","1px","0px","0px","0px"],"focus":["solid","2px","-3px","rgb(0, 255, 136)"],"focusInk":[0,255,136,255],"edge":[6,169,92,255],"text":[0,194,102,255],"stroke":[0,255,136,255],"motion":["none","all","0s",0,0,0],"roles":["rgba(0, 65, 198, 0.8)","rgb(0, 0, 0)"],"systemInk":[[0,65,198,204],[0,0,0,255]]},"after":{"sameHost":true,"focused":true,"active":true,"forced":false,"reduced":false,"effects":false,"dpr":1,"width":1440,"height":900,"rootType":"outline","box":[982,420,1345,477],"buttonBox":[982,420,1345,476],"iconBox":[1329,440,1345,456],"refs":["DIV","BUTTON","DIV"],"ids":["radix-_r_99_","radix-_r_9a_","radix-_r_9a_","radix-_r_99_"],"state":["closed","closed","false","closed",true,false,true],"shape":["none","0px","solid","1px","0px","0px","0px"],"focus":["solid","2px","-3px","rgb(0, 255, 136)"],"focusInk":[0,255,136,255],"edge":[6,169,92,255],"text":[0,194,102,255],"stroke":[0,255,136,255],"motion":["none","all","0s",0,0,0],"roles":["rgba(0, 65, 198, 0.8)","rgb(0, 0, 0)"],"systemInk":[[0,65,198,204],[0,0,0,255]]},"role":[6,169,92,255],"focusRole":[0,255,136,255],"contrast":2.290249270813801,"peer":{"point":[1072,473],"pixel":[0,255,136,255]},"strip":[{"point":[1072,474],"pixel":[0,255,136,255]},{"point":[1072,475],"pixel":[28,28,34,255]},{"point":[1072,476],"pixel":[6,169,92,255]},{"point":[1072,477],"pixel":[28,28,34,255]},{"point":[1072,478],"pixel":[28,28,34,255]}],"depth":[{"point":[1072,468],"pixel":[26,38,47,255]},{"point":[1072,469],"pixel":[28,28,34,255]},{"point":[1072,470],"pixel":[28,28,34,255]},{"point":[1072,471],"pixel":[28,28,34,255]},{"point":[1072,472],"pixel":[28,28,34,255]},{"point":[1072,473],"pixel":[0,255,136,255]},{"point":[1072,474],"pixel":[0,255,136,255]},{"point":[1072,475],"pixel":[28,28,34,255]},{"point":[1072,476],"pixel":[6,169,92,255]},{"point":[1072,477],"pixel":[28,28,34,255]},{"point":[1072,478],"pixel":[28,28,34,255]},{"point":[1072,479],"pixel":[28,28,34,255]},{"point":[1072,480],"pixel":[28,28,34,255]}]};
test('PCB seam samples the measured quiet exterior instead of the independent native inset focus pixels',()=>{
  const r=mountedSeamReceipt;
  const q=diagnostic.circuitSeamStrips(r.before.box)[0];
  assert.deepEqual(q,{label:'bottom seam',kind:'seam',peer:[1072,480],points:[[1072,475],[1072,476],[1072,477],[1072,478],[1072,479]]});
  const pixels=new Map(r.depth.map(row=>[row.point.join(','),row.pixel]));
  const at=point=>{const pixel=pixels.get(point.join(','));assert.ok(pixel,'same measured original PNG coordinate');return pixel;};
  const input={before:r.before,after:r.after,kind:'seam',peer:at(q.peer),pixels:q.points.map(at),label:r.label};
  assert.deepEqual(input.peer,quiet);
  assert.deepEqual(input.pixels,[quiet,seam,quiet,quiet,quiet]);
  assert.deepEqual([at([1072,473]),at([1072,474])],[lit,lit]);
  assert.ok(Math.abs(assertCircuitStrip(input)-5.520432086353169)<1e-9,'real seam against independent measured exterior');
});
test('PCB seam geometry keeps the exact native row and independent exterior at both quarter points across device-pixel boundaries',()=>{
  for(const [box,expected]of [
    [[982,420,1345,477],[
      {label:'bottom seam',kind:'seam',peer:[1072,480],points:[[1072,475],[1072,476],[1072,477],[1072,478],[1072,479]]},
      {label:'bottom seam',kind:'seam',peer:[1254,480],points:[[1254,475],[1254,476],[1254,477],[1254,478],[1254,479]]}
    ]],
    [[28.25,420.25,277.5,477.25],[
      {label:'bottom seam',kind:'seam',peer:[90,480],points:[[90,475],[90,476],[90,477],[90,478],[90,479]]},
      {label:'bottom seam',kind:'seam',peer:[215,480],points:[[215,475],[215,476],[215,477],[215,478],[215,479]]}
    ]],
    [[28.25,420.59375,277.5,477.59375],[
      {label:'bottom seam',kind:'seam',peer:[90,481],points:[[90,476],[90,477],[90,478],[90,479],[90,480]]},
      {label:'bottom seam',kind:'seam',peer:[215,481],points:[[215,476],[215,477],[215,478],[215,479],[215,480]]}
    ]]
  ]) assert.deepEqual(diagnostic.circuitSeamStrips(box),expected);
});
test('PCB corrected seam still rejects absent, displaced, doubled, wrong-role, bad-peer and low-contrast pixels in native media',()=>{
  const forcedMutants=[
    p=>{p.pixels[1]=white;},
    p=>{p.pixels[1]=white;p.pixels[2]=black;},
    p=>{p.pixels[2]=black;},
    p=>{p.pixels[1]=actual;},
    p=>{p.peer=[254,254,254,255];},
    p=>{p.pixels[0]=[254,254,254,255];},
    p=>{p.peer=[255,255,255,200];}
  ];
  for(const mutate of forcedMutants){const p=proof('seam');mutate(p);assert.throws(()=>assertCircuitStrip(p),{code:'ERR_ASSERTION'});}
  const ordinary=()=>{const p=proof('seam');p.before.forced=p.after.forced=false;p.before.edge=p.after.edge=seam;p.peer=quiet;p.pixels=[quiet,seam,quiet,quiet,quiet];return p;};
  for(const mutate of [
    p=>{p.pixels[1]=quiet;},
    p=>{p.pixels[1]=quiet;p.pixels[0]=seam;},
    p=>{p.pixels[4]=seam;},
    p=>{p.pixels[1]=lit;},
    p=>{p.peer=lit;},
    p=>{p.before.edge=p.after.edge=[80,80,80,255];p.peer=[65,65,65,255];p.pixels=[p.peer,p.before.edge,p.peer,p.peer,p.peer];}
  ]){const p=ordinary();mutate(p);assert.throws(()=>assertCircuitStrip(p),{code:'ERR_ASSERTION'});}
});
