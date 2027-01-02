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


// Synthetic application of the actual forced quiet-channel mismatch recorded by
// ordinary PR119 run 53245119931. Geometry and index are fixtures; the next
// mounted failure-only receipt is needed to identify the real backing.
function forcedQuietFault(index=0){
  const p=proof('seam'),peer=[239,252,254,255],different=[240,253,254,255];
  Object.assign(p.before,{width:320,height:900,forced:true,reduced:false,effects:true,rootType:'outline',
    box:[28,420.59375,277,477.59375],buttonBox:[28,420.59375,277,476.59375],iconBox:[261,440,277,456],
    refs:['DIV','BUTTON','DIV'],ids:['trigger','panel','panel','trigger'],
    state:['closed','closed','false','closed',true,false,true]});
  p.after=structuredClone(p.before);p.peer=peer;p.pixels=[peer,black,peer,peer,peer].map(x=>[...x]);p.pixels[index]=different;
  p.label='bottom seam @320';
  const coords={label:'bottom seam',kind:'seam',peer:[90,481],points:[[90,476],[90,477],[90,478],[90,479],[90,480]]};
  const points=Array.from({length:13},(_,i)=>[90,469+i]);
  const depth=points.map(point=>point[1]===coords.peer[1]?peer:point[1]>=476&&point[1]<=480?p.pixels[point[1]-476]:peer).map(x=>[...x]);
  const native={same:true,focused:true,active:true,viewport:[320,900,1],media:[true,false],box:p.before.box,buttonBox:p.before.buttonBox,
    iconBox:p.before.iconBox,refs:p.before.refs,ids:p.before.ids,state:p.before.state};
  const paint=Array(16).fill('unknown');
  const measured={native,rows:[{role:'item',tag:'DIV',box:p.before.box,paint},{role:'button',tag:'BUTTON',box:p.before.buttonBox,paint}],
    ancestors:[{role:'group',tag:'DIV',box:[28,420,277,680],paint},{role:'tile',tag:'DIV',box:[12,400,293,700],paint}],
    backdrop:{role:'backdrop',tag:'SPAN',box:[12,400,293,700],paint,before:paint,after:paint},
    hits:[coords.peer,...coords.points].map(point=>({point,center:point.map(n=>n+.5),at:['tile:DIV'],centerStack:['tile:DIV']}))};
  let error;try{assertCircuitStrip(p);}catch(cause){error=cause;}
  assert.ok(error instanceof assert.AssertionError);assert.equal(error.message.split('\n')[0],'bottom seam @320 forced quiet backing');
  assert.deepEqual(error.actual,different);assert.deepEqual(error.expected,peer);
  return {p,coords,points,depth,error,measured:structuredClone(measured),index};
}
test('PCB forced quiet failure records the original PNG mismatch index and exact passive native backing, without accepting',async()=>{
  for(const index of [0,3]){
    const f=forcedQuietFault(index),reads=[],backings=[],logs=[];
    await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{
      readDepth:async requested=>{reads.push(requested);return f.depth;},
      readBacking:async requested=>{backings.push(requested);return f.measured;},
      reportFailure:line=>logs.push(line)
    }),cause=>cause===f.error);
    assert.deepEqual(reads,[f.points]);assert.deepEqual(backings,[f.coords]);assert.equal(logs.length,1);
    const prefix='Circuit Accordion original forced quiet backing failure witness: ';
    assert.ok(logs[0].startsWith(prefix));const r=JSON.parse(logs[0].slice(prefix.length));
    assert.deepEqual(r.before,f.p.before);assert.deepEqual(r.after,f.p.after);
    assert.deepEqual(r.mismatch,{index,point:f.coords.points[index],actual:f.error.actual,expected:f.error.expected,operator:'deepStrictEqual'});
    assert.deepEqual(r.peer,{point:f.coords.peer,pixel:f.p.peer});
    assert.deepEqual(r.strip,f.coords.points.map((point,i)=>({point,pixel:f.p.pixels[i]})));
    assert.deepEqual(r.depth,f.points.map((point,i)=>({point,pixel:f.depth[i]})));
    assert.deepEqual(r.backing,f.measured);
    assert.throws(()=>assertCircuitStrip(f.p),cause=>cause.message===f.error.message,'original strict equality remains authoritative');
  }
});
test('PCB forced quiet diagnostic rejects fabricated state, error, coordinates, pixels and passive backing without displacing original error',async()=>{
  for(const mutate of [
    f=>{f.error=new Error(f.error.message);},
    f=>{f.error.actual=[239,253,254,255];},
    f=>{f.error.expected=[240,252,254,255];},
    f=>{f.error.operator='deepEqual';},
    f=>{f.p.before.width=f.p.after.width=1440;},
    f=>{f.p.before.forced=f.p.after.forced=false;},
    f=>{f.p.before.reduced=f.p.after.reduced=true;},
    f=>{f.p.before.effects=f.p.after.effects=false;},
    f=>{f.p.before.rootType=f.p.after.rootType='default';},
    f=>{f.p.after.box[0]++;},
    f=>{f.p.pixels[1]=white;},
    f=>{f.coords.peer[1]--;},
    f=>{f.coords.points[0][0]++;},
    f=>{f.depth[0][3]=128;},
    f=>{f.depth[12]=white;},
    f=>{f.depth[7]=white;},
    f=>{f.depth.pop();},
    f=>{f.measured.native.same=false;},
    f=>{f.measured.native.box[0]++;},
    f=>{f.measured.rows[0].role='button';},
    f=>{f.measured.ancestors.pop();},
    f=>{f.measured.backdrop.tag='DIV';},
    f=>{f.measured.hits[0].center[1]++;},
    f=>{f.measured.hits[0].at=[];}
  ]){
    const f=forcedQuietFault(),logs=[];mutate(f);
    // The captured AssertionError is always rethrown by identity, even when
    // an adverse receipt spoils the diagnostic preconditions or the read.
    await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{
      readDepth:async()=>f.depth,readBacking:async()=>f.measured,reportFailure:line=>logs.push(line)
    }),cause=>cause===f.error);assert.deepEqual(logs,[]);
  }
  for(const [readDepth,readBacking,reportFailure]of [
    [async()=>{throw Error('PNG decode');},async()=>null,()=>{}],
    [async f=>f,async()=>{throw Error('passive DOM');},()=>{}],
    [async f=>f,async f=>f,()=>{throw Error('logger');}]
  ]){
    const f=forcedQuietFault();
    await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.p,f.coords,{
      readDepth:()=>readDepth(f.depth),readBacking:()=>readBacking(f.measured),reportFailure
    }),cause=>cause===f.error);
  }
});


import { runInNewContext } from 'node:vm';
test('PCB forced passive backing reader uses only the held native row, known backdrop, bounded ancestors and predetermined hit cells',()=>{
  const f=forcedQuietFault(),calls=[];
  function element(role,tag,box,parent=null){
    return {role,tagName:tag,parentElement:parent,dataset:{},
      getBoundingClientRect(){calls.push(['box',role]);return {left:box[0],top:box[1],right:box[2],bottom:box[3]};}};
  }
  const tile=element('tile','DIV',[12,400,293,700]);
  const container=element('container','DIV',[12,420,293,700],tile);
  const backdrop=element('backdrop','SPAN',[12,420,293,700],container);
  const preview=element('preview','DIV',[28,420,277,680],container);
  const group=element('group','DIV',[28,420,277,680],preview);
  const item=element('item','DIV',f.p.before.box,group);
  const heading=element('heading','H3',f.p.before.buttonBox,item);
  const button=element('button','BUTTON',f.p.before.buttonBox,heading);
  const icon=element('icon','svg',f.p.before.iconBox,button);
  const panel=element('panel','DIV',[0,0,0,0],item);
  item.dataset={state:'closed',circuitAccordionRef:'DIV'};
  button.dataset={state:'closed',circuitAccordionRef:'BUTTON'};
  panel.dataset={state:'closed',circuitAccordionRef:'DIV'};
  button.id='trigger';panel.id='panel';panel.hidden=true;
  button.matches=selector=>{assert.equal(selector,':focus-visible');return true;};
  button.getAttribute=name=>({'aria-controls':'panel','aria-expanded':'false'})[name];
  panel.getAttribute=name=>({'aria-labelledby':'trigger'})[name];
  panel.getClientRects=()=>[];
  item.contains=el=>el===panel;
  group.closest=selector=>{assert.equal(selector,'[data-showcase-family="circuit-board"]');calls.push(['tile']);return tile;};
  tile.querySelectorAll=selector=>{assert.equal(selector,':scope > div > .arise-docs-version-backdrop');calls.push(['backdrop']);return [backdrop];};
  const row={item,heading,button,icon,panel},dom={group,rows:[row]},trace={group,rows:[row]};
  const ctx={dom,coords:f.coords,window:{__ariseCircuitAccordion:trace},innerWidth:320,innerHeight:900,devicePixelRatio:1,
    matchMedia:query=>({matches:query==='(forced-colors: active)'}),
    document:{activeElement:button,hasFocus:()=>true,elementsFromPoint:(x,y)=>{calls.push(['hit',x,y]);return [button,item,group,container,tile];}},
    getComputedStyle:(el,pseudo)=>{calls.push(['style',el.role,pseudo||null]);return new Proxy({}, {get:(_,key)=>String(key)});}};
  const read=()=>JSON.parse(JSON.stringify(runInNewContext('('+diagnostic.readCircuitForcedSeamBacking.toString()+')(dom,coords)',ctx)));
  assert.equal(typeof diagnostic.readCircuitForcedSeamBacking,'function');
  const result=read();
  assert.deepEqual(result.native,f.measured.native);
  assert.deepEqual(result.ancestors.map(el=>el.role),['group','ancestor-1','ancestor-2','tile']);
  assert.deepEqual(result.rows.map(el=>el.role),['item','button']);
  assert.equal(result.backdrop.tag,'SPAN');assert.equal(result.backdrop.paint.length,16);
  assert.deepEqual(calls.filter(c=>c[0]==='style'),[
    ['style','item',null],['style','button',null],['style','group',null],['style','preview',null],['style','container',null],['style','tile',null],
    ['style','backdrop',null],['style','backdrop','::before'],['style','backdrop','::after']
  ]);
  assert.deepEqual(calls.filter(c=>c[0]==='hit'),[f.coords.peer,...f.coords.points].flatMap(point=>[
    ['hit',...point],['hit',...point.map(n=>n+.5)]]));
  assert.ok(result.hits.every(r=>r.at.includes('button:BUTTON')&&r.at.includes('ancestor-2:DIV')&&!r.at.some(x=>x.includes('backdrop'))));
  for(const alter of [
    ()=>{ctx.window.__ariseCircuitAccordion={group,rows:[{...row,button:{}}]};return ()=>{ctx.window.__ariseCircuitAccordion=trace;};},
    ()=>{const old=tile.querySelectorAll;tile.querySelectorAll=()=>[];return ()=>{tile.querySelectorAll=old;};},
    ()=>{const old=backdrop.parentElement;backdrop.parentElement=element('wrong','DIV',[0,0,1,1]);return ()=>{backdrop.parentElement=old;};}
  ]){
    calls.length=0;const restore=alter();assert.equal(read(),null);restore();
    assert.ok(!calls.some(c=>c[0]==='style'||c[0]==='hit'),'stale or missing known native backing never sampled');
  }
});


// Exact mounted first-strip A receipt, plus synthetic second-strip/focus
// specimens for the control oracle. These are never claimed as mounted B/A′.
const forcedNaturalFirst={"before":{"sameHost":true,"focused":true,"active":true,"forced":true,"reduced":false,"effects":true,"dpr":1,"width":320,"height":900,"rootType":"outline","box":[28,436.59375,277,493.59375],"buttonBox":[28,436.59375,277,492.59375],"iconBox":[261,456.59375,277,472.59375],"refs":["DIV","BUTTON","DIV"],"ids":["radix-_r_9j_","radix-_r_9k_","radix-_r_9k_","radix-_r_9j_"],"state":["closed","closed","false","closed",true,false,true],"shape":["none","0px","solid","1px","0px","0px","0px"],"focus":["solid","2px","-3px","rgba(5, 0, 73, 0.8)"],"focusInk":[5,0,72,204],"edge":[0,0,0,255],"text":[0,0,0,255],"stroke":[0,255,136,255],"motion":["none","none","0.16s",0,0,0],"roles":["rgba(5, 0, 73, 0.8)","rgb(0, 0, 0)"],"systemInk":[[5,0,72,204],[0,0,0,255]]},"after":{"sameHost":true,"focused":true,"active":true,"forced":true,"reduced":false,"effects":true,"dpr":1,"width":320,"height":900,"rootType":"outline","box":[28,436.59375,277,493.59375],"buttonBox":[28,436.59375,277,492.59375],"iconBox":[261,456.59375,277,472.59375],"refs":["DIV","BUTTON","DIV"],"ids":["radix-_r_9j_","radix-_r_9k_","radix-_r_9k_","radix-_r_9j_"],"state":["closed","closed","false","closed",true,false,true],"shape":["none","0px","solid","1px","0px","0px","0px"],"focus":["solid","2px","-3px","rgba(5, 0, 73, 0.8)"],"focusInk":[5,0,72,204],"edge":[0,0,0,255],"text":[0,0,0,255],"stroke":[0,255,136,255],"motion":["none","none","0.16s",0,0,0],"roles":["rgba(5, 0, 73, 0.8)","rgb(0, 0, 0)"],"systemInk":[[5,0,72,204],[0,0,0,255]]},"peer":{"point":[90,497],"pixel":[239,252,254,255]},"strip":[{"point":[90,492],"pixel":[240,253,254,255]},{"point":[90,493],"pixel":[0,0,0,255]},{"point":[90,494],"pixel":[240,253,254,255]},{"point":[90,495],"pixel":[239,252,254,255]},{"point":[90,496],"pixel":[239,252,254,255]}],"mismatch":{"index":0,"point":[90,492],"actual":[240,253,254,255],"expected":[239,252,254,255],"operator":"deepStrictEqual"}};
const naturalFilter='drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)';
const ambientClass='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';
function filterControlFixture(){
  const before=forcedNaturalFirst.before,x=Math.floor((before.buttonBox[0]+before.buttonBox[2])/2),y=Math.round(before.buttonBox[1])+1;
  const strips=[...diagnostic.circuitSeamStrips(before.box),{label:'inset focus',kind:'focus',peer:[x,y+4],points:Array.from({length:5},(_,i)=>[x,y-2+i])}];
  const [il,it,ir,ib]=before.iconBox,x0=Math.ceil(il),y0=Math.ceil(it),x1=Math.floor(ir)-1,y1=Math.floor(ib)-1;
  const glyph=[];for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++)glyph.push([xx,yy]);
  const suffix=[[x0+1,y0+1],...glyph];
  const positions=[...strips.flatMap(s=>[s.peer,...s.points]),...suffix];
  const first=[forcedNaturalFirst.peer.pixel,...forcedNaturalFirst.strip.map(r=>r.pixel)];
  const aPixels=[...first,...[white,white,black,white,white,white],...[white,white,white,actual,actual,white],...suffix.map(()=>white)].map(v=>[...v]);
  const bPixels=[...[white,white,black,white,white,white],...[white,white,black,white,white,white],...[white,white,white,actual,actual,white],...suffix.map(()=>white)].map(v=>[...v]);
  const owner={same:true,filter:naturalFilter,running:false,style:null,inlineFilter:['',''],otherInline:[],ownerClass:ambientClass,
    paint:['rgba(255,255,255,0)','none','1','none','all','0.3s'],ownerBox:[28,436.59375,277,607.59375],
    rootBox:[28,436.59375,277,607.59375],viewport:[320,900,1],scroll:[0,1900]};
  const lease={owner,before,after:before,pixels:aPixels};
  const natural=structuredClone(lease),isolated=structuredClone({...lease,pixels:bPixels,owner:{...owner,filter:'none',style:'filter: none !important;',inlineFilter:['none','important']}});
  const restored=structuredClone(lease),input={kind:'seam',before:forcedNaturalFirst.before,after:forcedNaturalFirst.after,peer:first[0],pixels:first.slice(1),label:'bottom seam @320'};
  let error;try{assertCircuitStrip(input);}catch(e){error=e;}
  assert.ok(error instanceof assert.AssertionError);assert.equal(error.message.split('\n')[0],'bottom seam @320 forced quiet backing');
  return {error,input,coords:strips[0],strips,positions,natural,isolated,restored};
}
test('PCB failure-only filter control requires exact A/B/A′ owner and all original predetermined pixels, with strict B seam/focus',()=>{
  const f=filterControlFixture();assert.equal(typeof diagnostic.assertCircuitFilterOnlyControl,'function');
  const r=diagnostic.assertCircuitFilterOnlyControl(f);
  assert.deepEqual(r,{ratios:[21,21,11.309774587047812],restoredExact:true,pixelCount:f.positions.length,filter:naturalFilter});
  assert.throws(()=>assertCircuitStrip(f.input),e=>e.message===f.error.message,'natural A still fails original forced oracle');
});
test('PCB filter-only causal witness rejects wrong owner/style/role, changed A′, substituted coordinates, weak B or wrong original error',()=>{
  for(const mutate of [
    f=>{f.natural.owner.filter='blur(2px)';},f=>{f.natural.owner.ownerClass='caller';},f=>{f.isolated.owner.filter=naturalFilter;},
    f=>{f.isolated.owner.running=true;},f=>{f.isolated.owner.inlineFilter=['none',''];},f=>{f.isolated.owner.otherInline=[['opacity','0.5','']];},
    f=>{f.isolated.owner.paint[2]='0.9';},f=>{f.isolated.owner.rootBox[0]++;},f=>{f.isolated.owner.same=false;},
    f=>{f.isolated.after.state[0]='open';},f=>{f.isolated.before.active=false;},f=>{f.restored.owner.style='filter: none';},
    f=>{f.restored.pixels.at(-1)[0]--;},f=>{f.natural.pixels[1][0]--;},f=>{f.positions[0][1]++;},f=>{f.strips[1].peer[0]++;},
    f=>{f.isolated.pixels[2]=white;},f=>{f.isolated.pixels[8]=white;},f=>{f.isolated.pixels[5]=[254,255,255,255];},
    f=>{f.isolated.pixels[15]=black;},f=>{f.error=new Error(f.error.message);},f=>{f.error.actual=[240,252,254,255];}
  ]){
    const f=filterControlFixture();mutate(f);assert.throws(()=>diagnostic.assertCircuitFilterOnlyControl(f),{code:'ERR_ASSERTION'});
  }
});


// The actual passive CSSOM backing and original depth receipt are copied
// from the same failing normal PR119 image. B/A′ specimens remain synthetic.
const forcedControlBacking={"native":{"same":true,"focused":true,"active":true,"viewport":[320,900,1],"media":[true,false],"box":[28,436.59375,277,493.59375],"buttonBox":[28,436.59375,277,492.59375],"iconBox":[261,456.59375,277,472.59375],"refs":["DIV","BUTTON","DIV"],"ids":["radix-_r_9j_","radix-_r_9k_","radix-_r_9k_","radix-_r_9j_"],"state":["closed","closed","false","closed",true,false,true]},"rows":[{"role":"item","tag":"DIV","box":[28,436.59375,277,493.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","block","static","normal"]},{"role":"button","tag":"BUTTON","box":[28,436.59375,277,492.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgba(5, 0, 73, 0.8)","none","auto","flex","static","normal"]}],"ancestors":[{"role":"group","tag":"DIV","box":[28,436.59375,277,607.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","block","static","normal"]},{"role":"ancestor-1","tag":"DIV","box":[28,436.59375,277,607.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)","normal","none","none","rgb(0, 0, 0)","none","auto","block","static","normal"]},{"role":"ancestor-2","tag":"DIV","box":[28,436.59375,277,607.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","block","static","normal"]},{"role":"ancestor-3","tag":"DIV","box":[28,436.59375,277,607.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","flex","static","normal"]},{"role":"ancestor-4","tag":"DIV","box":[28,436.59375,277,607.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","flex","relative","normal"]},{"role":"ancestor-5","tag":"DIV","box":[12,420.59375,293,623.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","flex","relative","normal"]},{"role":"ancestor-6","tag":"DIV","box":[12,420.59375,293,623.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","block","relative","normal"]},{"role":"tile","tag":"DIV","box":[12,380.59375,293,623.59375],"paint":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","auto","block","relative","normal"]}],"backdrop":{"role":"backdrop","tag":"SPAN","box":[12,420.59375,293,623.59375],"paint":["rgb(255, 255, 255)","none","20px 20px","0% 0%","auto","1","none","normal","polygon(clamp(0px, 12px, 50%) 0px, calc(100% - clamp(0px, 12px, 50%)) 0px, 100% clamp(0px, 12px, 50%), 100% calc(100% - clamp(0px, 12px, 50%)), calc(100% - clamp(0px, 12px, 50%)) 100%, clamp(0px, 12px, 50%) 100%, 0px calc(100% - clamp(0px, 12px, 50%)), 0px clamp(0px, 12px, 50%), clamp(0px, 12px, 50%) 0px)","none","rgb(0, 0, 0)","none","none","block","absolute","normal"],"before":["rgb(0, 0, 0)","none","auto","0% 0%","none","1","none","normal","polygon(evenodd, clamp(0px, 12px, 50%) 0px, calc(100% - clamp(0px, 12px, 50%)) 0px, 100% clamp(0px, 12px, 50%), 100% calc(100% - clamp(0px, 12px, 50%)), calc(100% - clamp(0px, 12px, 50%)) 100%, clamp(0px, 12px, 50%) 100%, 0px calc(100% - clamp(0px, 12px, 50%)), 0px clamp(0px, 12px, 50%), clamp(0px, 12px, 50%) 0px, clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%) clamp(0px, 1px, 50%), clamp(0px, 1px, 50%) clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%), clamp(0px, 1px, 50%) calc(100% - clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%)), clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%) calc(100% - clamp(0px, 1px, 50%)), calc(100% - clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%)) calc(100% - clamp(0px, 1px, 50%)), calc(100% - clamp(0px, 1px, 50%)) calc(100% - clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%)), calc(100% - clamp(0px, 1px, 50%)) clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%), calc(100% - clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%)) clamp(0px, 1px, 50%), clamp(clamp(0px, 1px, 50%), clamp(0px, 12px, 50%) + (0.414214 * clamp(0px, 1px, 50%)), 50%) clamp(0px, 1px, 50%))","none","rgb(204, 247, 255)","none","none","block","absolute","\"\""],"after":["rgba(255, 255, 255, 0)","none","auto","0% 0%","auto","1","none","normal","none","none","rgb(0, 0, 0)","none","none","inline","static","none"]},"hits":[{"point":[90,497],"center":[90.5,497.5],"at":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"],"centerStack":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"]},{"point":[90,492],"center":[90.5,492.5],"at":["button:BUTTON","other:H3","item:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"],"centerStack":["button:BUTTON","other:H3","item:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"]},{"point":[90,493],"center":[90.5,493.5],"at":["other:BUTTON","other:H3","other:DIV","item:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"],"centerStack":["other:BUTTON","other:H3","other:DIV","item:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"]},{"point":[90,494],"center":[90.5,494.5],"at":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"],"centerStack":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"]},{"point":[90,495],"center":[90.5,495.5],"at":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"],"centerStack":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"]},{"point":[90,496],"center":[90.5,496.5],"at":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"],"centerStack":["other:BUTTON","other:H3","other:DIV","group:DIV","ancestor-1:DIV","ancestor-2:DIV","ancestor-3:DIV","ancestor-4:DIV","ancestor-5:DIV","ancestor-6:DIV","tile:DIV","other:DIV","other:DIV","other:DIV","other:MAIN","other:DIV","other:DIV","other:BODY","other:HTML"]}]};
const forcedControlDepth=[[235,251,254,255],[236,251,254,255],[237,251,254,255],[238,252,254,255],[239,252,254,255],[52,51,109,255],[52,51,109,255],[240,253,254,255],[0,0,0,255],[240,253,254,255],[239,252,254,255],[239,252,254,255],[239,252,254,255]];
test('PCB control runs only from the exact native forced failure and unique source-owned ambient wrapper',async()=>{
  const f=filterControlFixture(),calls=[],logs=[];
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.input,f.coords,{
    readDepth:async()=>forcedControlDepth,readBacking:async()=>forcedControlBacking,
    controlFilter:async request=>{calls.push(request);return f;},reportFailure:line=>logs.push(line)
  }),e=>e===f.error);
  assert.equal(calls.length,1);assert.equal(calls[0].error,f.error);assert.deepEqual(calls[0].coords,f.coords);
  assert.equal(logs.length,2);assert.ok(logs[0].startsWith('Circuit Accordion original forced quiet backing failure witness: '));
  assert.ok(logs[1].startsWith('Circuit Accordion filter-only causal witness: '));
  for(const alter of [
    b=>{b.ancestors[1].paint[6]='none';},b=>{b.ancestors[2].paint[6]=naturalFilter;},
    b=>{b.rows[0].paint[6]='blur(1px)';},b=>{b.backdrop.paint[1]='linear-gradient(red,blue)';},
    b=>{b.backdrop.paint[0]='rgb(239, 252, 254)';}
  ]){
    const backing=structuredClone(forcedControlBacking),calls=[];alter(backing);
    await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.input,f.coords,{
      readDepth:async()=>forcedControlDepth,readBacking:async()=>backing,
      controlFilter:async()=>{calls.push(true);return f;},reportFailure:()=>{}
    }),e=>e===f.error);assert.deepEqual(calls,[]);
  }
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.input,f.coords,{
    readDepth:async()=>forcedControlDepth,readBacking:async()=>forcedControlBacking,
    controlFilter:async()=>{throw Error('capture unavailable');},reportFailure:()=>{}
  }),e=>e===f.error);
});

test('PCB filter lease changes only one held native wrapper filter and restores exact inline state even if later state is stale',()=>{
  assert.equal(typeof diagnostic.circuitFilterOwner,'function');
  const calls=[],attrs={class:ambientClass};
  const values=new Map(),style={setProperty(key,value,priority){calls.push(['set',key,value,priority]);values.set(key,[value,priority]);attrs.style='filter: none !important;';},
    getPropertyValue(key){return values.get(key)?.[0]??'';},getPropertyPriority(key){return values.get(key)?.[1]??'';},[Symbol.iterator](){return values.keys();}};
  const box=()=>({left:28,top:436.59375,right:277,bottom:607.59375});
  const owner={isConnected:true,style,getBoundingClientRect:box,getAnimations:()=>[],getAttribute:k=>attrs[k]??null,
    removeAttribute(k){calls.push(['remove',k]);delete attrs[k];values.delete('filter');},
    setAttribute(k,v){calls.push(['attribute',k,v]);attrs[k]=v;}};
  const group={isConnected:true,parentElement:owner,getBoundingClientRect:box};
  const button={isConnected:true,matches:key=>key===':focus-visible'},item={isConnected:true},icon={isConnected:true},panel={isConnected:true},row={button,item,icon,panel};
  const dom={group,rows:[row]},trace={group,rows:[row]};
  const ctx={dom,window:{__ariseCircuitAccordion:trace},document:{activeElement:button,hasFocus:()=>true},
    innerWidth:320,innerHeight:900,devicePixelRatio:1,scrollX:0,scrollY:1900,matchMedia:()=>({matches:true}),
    getComputedStyle:()=>({filter:values.has('filter')?'none':naturalFilter,backgroundColor:'transparent',backgroundImage:'none',opacity:'1',transform:'none',transitionProperty:'all',transitionDuration:'0.3s'})};
  const action=name=>JSON.parse(JSON.stringify(runInNewContext('('+diagnostic.circuitFilterOwner.toString()+')(dom,'+JSON.stringify(name)+')',ctx)));
  const a=action('install');assert.equal(a.filter,naturalFilter);assert.equal(a.style,null);
  const b=action('isolate');assert.equal(b.filter,'none');assert.deepEqual(b.inlineFilter,['none','important']);
  assert.deepEqual(action('restore'),a);assert.equal(action('clear'),true);
  assert.deepEqual(calls,[['set','filter','none','important'],['remove','style']]);
  action('install');action('isolate');ctx.document.activeElement={};assert.equal(action('read'),null);
  assert.equal(action('clear'),true);assert.equal(attrs.style,undefined);assert.equal(ctx.window.__ariseCircuitFilterOnlyControl,undefined);
  assert.deepEqual(calls,[['set','filter','none','important'],['remove','style'],['set','filter','none','important'],['remove','style']]);
});


// Failure-only rejection specimens: no real failed predicate is inferred
// from the prior browser's generic install error.
function rejectedLeaseFixture(){
  const calls=[],attrs={class:ambientClass},values=new Map();
  const box=()=>({left:28,top:436.59375,right:277,bottom:607.59375});
  const style={setProperty(key,value,priority){calls.push(['set',key,value,priority]);},getPropertyValue:key=>values.get(key)?.[0]??'',
    getPropertyPriority:key=>values.get(key)?.[1]??'', [Symbol.iterator](){return values.keys();}};
  const node=(tagName,id)=>({tagName,id,isConnected:true,getBoundingClientRect:box});
  const owner={...node('DIV',''),style,getAnimations:()=>[],getAttribute:k=>attrs[k]??null,
    removeAttribute(k){calls.push(['remove',k]);},setAttribute(k,v){calls.push(['attribute',k,v]);}};
  const group={...node('DIV','group'),parentElement:owner};
  const button={...node('BUTTON','trigger'),matches:k=>k===':focus-visible'},item=node('DIV','item'),icon=node('svg','icon'),panel=node('DIV','panel'),heading=node('H3','heading');
  const row={button,item,icon,panel,heading},dom={group,rows:[row]},trace={group,rows:[row]};
  const ctx={dom,window:{__ariseCircuitAccordion:trace},document:{activeElement:button,hasFocus:()=>true},
    innerWidth:320,innerHeight:900,devicePixelRatio:1,scrollX:0,scrollY:1900,matchMedia:()=>({matches:true}),
    getComputedStyle:()=>({filter:naturalFilter})};
  const read=()=>JSON.parse(JSON.stringify(runInNewContext('('+diagnostic.circuitFilterOwner.toString()+')(dom,"install")',ctx)));
  return {calls,attrs,owner,group,row,dom,trace,ctx,read};
}
test('PCB unavailable filter install records each exact existing guard and animation state without installing or mutating a lease',()=>{
  const mutations=[
    ['classMatches',f=>{f.attrs.class='caller';}],['styleNull',f=>{f.attrs.style='opacity: 1;';}],
    ['filterMatches',f=>{f.ctx.getComputedStyle=()=>({filter:'blur(1px)'});}],
    ['animationsSettled',f=>{f.owner.getAnimations=()=>[{pending:true,playState:'running',transitionProperty:'filter',currentTime:125,startTime:500,effect:{getComputedTiming:()=>({duration:300,delay:0,endTime:300,activeDuration:300,progress:.416})}}];}],
    ['sameGroup',f=>{f.ctx.window.__ariseCircuitAccordion={group:{},rows:[f.row]};}],
    ['sameRows',f=>{f.ctx.window.__ariseCircuitAccordion={group:f.group,rows:[{...f.row,button:{}}]};}],
    ['allConnected',f=>{f.row.panel.isConnected=false;}],['activeButton',f=>{f.ctx.document.activeElement={tagName:'BUTTON',id:'elsewhere'};}],
    ['documentFocus',f=>{f.ctx.document.hasFocus=()=>false;}],['focusVisible',f=>{f.row.button.matches=()=>false;}],
    ['forced',f=>{f.ctx.matchMedia=()=>({matches:false});}],['leaseAbsent',f=>{f.ctx.window.__ariseCircuitFilterOnlyControl={marker:'existing'};}]
  ];
  for(const [key,mutate] of mutations){
    const f=rejectedLeaseFixture();mutate(f);
    const existing=f.ctx.window.__ariseCircuitFilterOnlyControl,result=f.read();
    assert.equal(result.installRejected,true);assert.equal(result.receipt.guard[key],false,key);
    assert.equal(result.receipt.className,f.attrs.class);assert.equal(result.receipt.style,f.attrs.style??null);
    assert.equal(result.receipt.filter,f.ctx.getComputedStyle().filter);
    assert.equal(result.receipt.held, result.receipt.guard.held);
    assert.deepEqual(f.calls,[],'no write on rejected native owner');
    assert.equal(f.ctx.window.__ariseCircuitFilterOnlyControl,existing,'no new lease or existing lease deletion on rejection');
    assert.equal(diagnostic.assertCircuitFilterInstallRejection(result.receipt),true);
    if(key==='animationsSettled')assert.deepEqual(result.receipt.animations,[{pending:true,playState:'running',transitionProperty:'filter',animationName:null,
      currentTime:125,startTime:500,timing:{duration:300,delay:0,endTime:300,activeDuration:300,progress:.416}}]);
  }
  const f=rejectedLeaseFixture();f.attrs.class='caller';const receipt=f.read().receipt;
  const bad=structuredClone(receipt);bad.guard.classMatches=true;assert.throws(()=>diagnostic.assertCircuitFilterInstallRejection(bad),{code:'ERR_ASSERTION'});
  const bad2=structuredClone(receipt);bad2.guard.held=false;assert.throws(()=>diagnostic.assertCircuitFilterInstallRejection(bad2),{code:'ERR_ASSERTION'});
});
test('PCB exact rejected install receipt is logged only with original qualified quiet failure and original A error identity',async()=>{
  const f=filterControlFixture(),lease=rejectedLeaseFixture();lease.attrs.class='caller';const receipt=lease.read().receipt,logs=[];
  const e=Object.assign(Error('actual native Circuit ambient filter owner unavailable'),{installReceipt:receipt});
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.input,f.coords,{
    readDepth:async()=>forcedControlDepth,readBacking:async()=>forcedControlBacking,controlFilter:async()=>{throw e;},reportFailure:line=>logs.push(line)
  }),cause=>cause===f.error);
  const prefix='Circuit Accordion filter-only install rejection: ';
  const found=logs.find(line=>line.startsWith(prefix));assert.ok(found);assert.deepEqual(JSON.parse(found.slice(prefix.length)),receipt);
  assert.ok(logs.some(line=>line.startsWith('Circuit Accordion original forced quiet backing failure witness: ')));
  const forged=structuredClone(receipt);forged.guard.classMatches=true;const malformed=Object.assign(Error(e.message),{installReceipt:forged}),badLogs=[];
  await assert.rejects(()=>diagnostic.rethrowCircuitSeamContrastFailure(f.error,f.input,f.coords,{
    readDepth:async()=>forcedControlDepth,readBacking:async()=>forcedControlBacking,controlFilter:async()=>{throw malformed;},reportFailure:line=>badLogs.push(line)
  }),cause=>cause===f.error);
  assert.ok(!badLogs.some(line=>line.startsWith(prefix)));
});


const correctedAmbientClass=ambientClass+' forced-colors:[filter:none] forced-colors:[transition-property:color]';
const correctedOwnerProof={className:correctedAmbientClass,style:null,filter:'none',transitionProperty:'color',transitionDuration:'0.3s'};
// The measured forced native owner was not yet at rest: exactly one running
// color CSSTransition, 100.1ms of the authored 300ms, no pending/replay.
function finiteColorFixture(){
  const held=rejectedLeaseFixture(),{owner,group,dom,trace,ctx}=held;
  const extra=index=>{
    const item={isConnected:true},button={isConnected:true,matches:k=>k===':focus-visible'},
      panel={isConnected:true},icon={isConnected:true},heading={isConnected:true};
    return {item,button,panel,icon,heading};
  };
  dom.rows.push(extra(1),extra(2));trace.rows.push(dom.rows[1],dom.rows[2]);
  group.dataset={type:'outline'};
  held.attrs.class=correctedAmbientClass;
  const liveEffects={getAttribute:key=>key==='aria-pressed'?'true':null};
  ctx.document.querySelector=key=>key==='circuit'?group:key==='effects'?liveEffects:null;
  ctx.matchMedia=query=>({matches:query==='(forced-colors: active)'});
  const computedOwner={filter:'none',transitionProperty:'color',transitionDuration:'0.3s'};
  ctx.getComputedStyle=()=>computedOwner;
  let done,reject,awaited=0,timer,cleared=0;
  class CSSTransition{
    constructor(){this.pending=false;this.playState='running';this.transitionProperty='color';this.currentTime=100.1;this.startTime=500;
      this.playbackRate=1;this.effect={target:owner,getComputedTiming:()=>({duration:300,delay:0,endTime:300,activeDuration:300,progress:.4581,iterations:1})};
      this.promise=new Promise((resolve,fail)=>{done=resolve;reject=fail;});}
    get finished(){awaited++;return this.promise;}
  }
  const animation=new CSSTransition();
  let list=[animation];owner.getAnimations=()=>list;
  ctx.CSSTransition=CSSTransition;ctx.setTimeout=(callback,ms)=>{assert.ok(ms<=400);timer=callback;return 1;};
  ctx.clearTimeout=()=>{cleared++;};
  const expected={width:320,height:900,dpr:1,forced:true,reduced:false,effects:true,rootType:'outline',sameHost:true,focused:true,active:true};
  const read=()=>runInNewContext('('+diagnostic.awaitCircuitForcedColorOwner.toString()+')(dom,expected,"circuit","effects")',{...ctx,expected});
  const settle=()=>{animation.playState='finished';animation.currentTime=300;list=[];done(animation);};
  return {...held,animation,read,expected,settle,computedOwner,fail:()=>reject(Error('canceled')),expire:()=>timer?.(),list:value=>{list=value;},awaited:()=>awaited,cleared:()=>cleared};
}

test('PCB pre-A settlement waits only one exact measured finite native color transition without a lease or mutation',async()=>{
  const f=finiteColorFixture();const promise=f.read();
  assert.equal(f.awaited(),1,'actual color transition naturally awaited once');
  f.settle();
  const result=JSON.parse(JSON.stringify(await promise));
  assert.equal(result.status,'finished');assert.equal(result.duration,300);assert.equal(result.currentTime,100.1);assert.deepEqual(result.owner,correctedOwnerProof);
  assert.equal(f.cleared(),1);assert.deepEqual(f.calls,[]);assert.equal(f.ctx.window.__ariseCircuitFilterOnlyControl,undefined);
  const already=finiteColorFixture();already.list([]);
  assert.deepEqual(JSON.parse(JSON.stringify(await already.read())),{status:'already-settled',owner:correctedOwnerProof});
  assert.equal(already.awaited(),0);assert.deepEqual(already.calls,[]);
});

test('PCB pre-A settlement never waits hostile/unrelated/replayed motion or unqualified owner and fails closed after a changed/canceled/bounded wait',async()=>{
  for(const mutate of [
    f=>f.animation.pending=true,f=>f.animation.transitionProperty='filter',f=>f.animation.currentTime=Infinity,
    f=>f.animation.currentTime=300,f=>f.animation.playbackRate=0,f=>f.animation.startTime=null,
    f=>f.animation.effect.target=f.group,f=>f.animation.effect.getComputedTiming=()=>({duration:Infinity}),
    f=>f.animation.effect.getComputedTiming=()=>({duration:300,delay:100,endTime:400,activeDuration:300,progress:.2,iterations:1}),
    f=>f.animation.effect.getComputedTiming=()=>({duration:300,delay:0,endTime:300,activeDuration:300,progress:.2,iterations:2}),
    f=>f.list([f.animation,f.animation]),f=>f.animation.playState='paused',f=>f.attrs.class='wrong',
    f=>f.attrs.style='opacity: 1',f=>f.row.panel.isConnected=false,f=>f.ctx.document.activeElement={},
    f=>f.ctx.window.__ariseCircuitFilterOnlyControl={held:true},f=>f.expected.forced=false,
    f=>f.ctx.matchMedia=()=>({matches:true}),f=>f.attrs.class=ambientClass,
    f=>f.ctx.getComputedStyle=()=>({filter:naturalFilter,transitionProperty:'color',transitionDuration:'0.3s'}),
    f=>f.ctx.getComputedStyle=()=>({filter:'none',transitionProperty:'all',transitionDuration:'0.3s'}),
    f=>f.ctx.getComputedStyle=()=>({filter:'none',transitionProperty:'color, filter',transitionDuration:'0.3s'}),
    f=>f.ctx.getComputedStyle=()=>({filter:'none',transitionProperty:'color',transitionDuration:'0.1s'}),
  ]){const f=finiteColorFixture();mutate(f);const result=await f.read();assert.equal(result.status,'unavailable');assert.equal(f.awaited(),0);assert.deepEqual(f.calls,[]);}
  for(const finish of [
    f=>{f.group.parentElement={};f.settle();},
    f=>{f.ctx.document.activeElement={};f.settle();},
    f=>{f.attrs.class=ambientClass;f.settle();},
    f=>{f.computedOwner.filter=naturalFilter;f.settle();},
    f=>{f.computedOwner.transitionProperty='all';f.settle();},
  ]){
    const f=finiteColorFixture(),p=f.read();finish(f);const result=await p;assert.equal(result.status,'unavailable');assert.equal(f.awaited(),1);assert.deepEqual(f.calls,[]);
  }
  const replaced=finiteColorFixture(),rp=replaced.read();replaced.settle();replaced.list([{pending:false,playState:'running',transitionProperty:'color'}]);
  assert.equal((await rp).status,'unavailable');assert.equal(replaced.awaited(),1);assert.deepEqual(replaced.calls,[]);
  const canceled=finiteColorFixture(),cp=canceled.read();canceled.fail();assert.equal((await cp).status,'unavailable');assert.equal(canceled.cleared(),1);
  const timed=finiteColorFixture(),tp=timed.read();timed.expire();assert.equal((await tp).status,'unavailable');assert.equal(timed.cleared(),1);assert.deepEqual(timed.calls,[]);
});

test('PCB pre-A receipt cannot bless an unresolved or fabricated owner after original strict paint',()=>{
  assert.equal(diagnostic.assertCircuitForcedOwnerSettlement({status:'already-settled',owner:correctedOwnerProof}),true);
  assert.equal(diagnostic.assertCircuitForcedOwnerSettlement({status:'finished',duration:300,currentTime:100.1,owner:correctedOwnerProof}),true);
  for(const value of [null,undefined,false,{}, {status:'unavailable',reason:'canceled'}, {status:'finished',duration:Infinity,currentTime:100},
    {status:'finished',duration:300,currentTime:301}, {status:'finished',duration:300,currentTime:null}, {status:'already-settled',waited:true,owner:correctedOwnerProof},
    {status:'already-settled'}, {status:'already-settled',owner:{...correctedOwnerProof,filter:naturalFilter}},
    {status:'already-settled',owner:{...correctedOwnerProof,transitionProperty:'all'}},
    {status:'finished',duration:300,currentTime:100.1,owner:{...correctedOwnerProof,className:ambientClass}}])
    assert.throws(()=>diagnostic.assertCircuitForcedOwnerSettlement(value),{code:'ERR_ASSERTION'});
});

test('PCB pre-A native color completion rejects same-object replay, changed effect or retargeted effect before blessing the owner',async()=>{
  for(const alter of [
    f=>{f.animation.startTime+=10;},
    f=>{f.animation.effect={...f.animation.effect};},
    f=>{f.animation.effect.target=f.group;},
    f=>{f.animation.playbackRate=2;},
  ]){
    const f=finiteColorFixture(),pending=f.read();assert.equal(f.awaited(),1);
    f.settle();alter(f);
    assert.equal((await pending).status,'unavailable');assert.equal(f.cleared(),1);assert.deepEqual(f.calls,[]);
  }
});

test('PCB actual forced owned chevron role receipts require ButtonText on both enabled rows and native disabled GrayText',()=>{
  assert.equal(typeof diagnostic.assertCircuitForcedGlyphRoles,'function');
  const gray=[109,109,109,255],lime=[0,255,136,255];
  const before={...structuredClone(nativeForced),stroke:black,glyphInk:[black,gray],glyphStrokes:[[false,black],[false,black],[true,gray]]};
  const after=structuredClone(before);
  assert.equal(diagnostic.assertCircuitForcedGlyphRoles(before,after),true);
  for(const mutate of [
    p=>{p.stroke=lime;},p=>{p.glyphStrokes[0][1]=lime;},p=>{p.glyphStrokes[1][1]=gray;},
    p=>{p.glyphStrokes[2][1]=black;},p=>{p.glyphStrokes[2][0]=false;},p=>{p.glyphStrokes.pop();},
    p=>{p.glyphInk[0]=[0,0,0,0];},p=>{p.glyphInk[1]=[Infinity,0,0,255];},p=>{p.glyphInk.pop();},
    p=>{p.forced=false;},
  ]){
    const wrong=structuredClone(before);mutate(wrong);
    assert.throws(()=>diagnostic.assertCircuitForcedGlyphRoles(wrong,structuredClone(wrong)),{code:'ERR_ASSERTION'});
  }
  const changed=structuredClone(after);changed.glyphStrokes[1][1]=lime;
  assert.throws(()=>diagnostic.assertCircuitForcedGlyphRoles(before,changed),{code:'ERR_ASSERTION'});
  const replaced=structuredClone(after);replaced.glyphInk[1]=black;
  assert.throws(()=>diagnostic.assertCircuitForcedGlyphRoles(before,replaced),{code:'ERR_ASSERTION'});
});
