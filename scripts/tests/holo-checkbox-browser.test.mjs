import assert from 'node:assert/strict';
import test from 'node:test';
import {verifyHoloCheckboxState,holoCheckboxPoints,verifyHoloCheckboxPixels,holoGlyphClip,verifyHoloGlyphPixels,verifyHoloGlyphCapture} from '../holo-checkbox-browser.mjs';

const ids=['checkbox-holo-frame','checkbox-holo-frame-mixed'];
const fill=[0,221,255,255],ink=[10,14,20,255],white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204];
function fixture(forced=false,mixed=false){
  const states=['checked','indeterminate'],sprite=mixed?'minus':'check',visible=kind=>kind===sprite,stroke=forced?black:ink;
  const marks=['check','minus'].map(kind=>({kind,decoration:'true',state:null,
    display:visible(kind)?'block':'none',visibility:'visible',stroke,opacity:['1','1'],
    box:visible(kind)?[42,202,58,218]:[0,0,0,0],path:visible(kind)?kind==='check'?[44.5,206,55.5,214]:[45,210,55,210]:[0,0,0,0],
    matrix:visible(kind)?[2/3,0,0,2/3]:null,origin:visible(kind)?[42,202]:null,viewBox:'0 0 24 24',width:'3px',cap:'round',join:'round',vectorEffect:'none',ownStyle:null}));
  const s={same:true,id:ids[mixed?1:0],variant:'primary',width:320,height:900,page:320,dpr:1,box:[40,200,60,220],hit:true,focus:true,
    rows:states.map(state=>({native:['BUTTON','button','checkbox','BUTTON',true,true],state,aria:state==='checked'?'true':'mixed',proxy:true,checked:state==='checked',mixed:state==='indeterminate'})),
    data:[['holo-check','yes']],events:[],state:mixed?'indeterminate':'checked',indicator:mixed?'indeterminate':'checked',group:true,type:'default',size:'md',markers:marks,
    track:forced?white:fill,ink:stroke,edge:forced?black:fill,focusInk:forced?highlight:fill,
    border:Array(4).fill(['1px','solid',forced?black:fill]),radii:Array(4).fill('0px'),outline:['solid','2px','2px'],
    adjust:'auto',fill,dim:[0,119,199,255],system:{ButtonFace:white,ButtonText:black,Highlight:highlight},
    forced,reduced:true,transition:'none',pending:false};
  return [s,{width:320,variant:'primary',states,id:s.id,forced,reduced:true}];
}
function paint(s){
  const groups=holoCheckboxPoints(s),back=s.forced?white:[25,49,59,255],focus=s.forced?[55,51,109,255]:fill;
  return Object.fromEntries(Object.entries(groups).map(([k,coords])=>[k,k.startsWith('focus')?
    [focus,focus,back,back,back,back,s.edge].map(c=>c.slice()):
    coords.map((_,i)=>(i===coords.length-1?back:s.edge).slice())]));
}
test('native Holo tri-state paint receipt requires real proxy/marker ownership, physical edges and two measured focus pixels',()=>{
  for(const forced of [false,true])for(const mixed of [false,true]){
    const [s,options]=fixture(forced,mixed);
    const mark=verifyHoloCheckboxState(s,options);
    assert.equal(mark.kind,mixed?'minus':'check');
    const actual=verifyHoloCheckboxPixels(s,paint(s));
    assert.equal(actual.edgeRatios.length,4);assert.ok(actual.edgeRatios.every(v=>v>=3));assert.ok(actual.focusRatio>=3);
    if(forced)assert.ok(actual.focusRatio>11.3);
  }
  const [good,options]=fixture(true,true);
  for(const corrupt of [
    s=>s.same=false,s=>s.rows[1].mixed=false,s=>s.rows[1].checked=true,s=>s.rows[0].native[3]='DIV',
    s=>s.rows[1].aria='true',s=>s.rows[1].proxy=false,s=>s.data.push(['holo-mixed','yes']),
    s=>s.markers[0].display='block',s=>s.markers[1].decoration=null,s=>s.markers[1].stroke=[255,255,255,255],
    s=>s.focus=false,s=>s.pending=true,s=>s.border[0]=['0px','none',black],s=>s.radii[0]='3px',
    s=>s.focusInk=[10,14,20,255],s=>s.adjust='none',s=>s.transition='color',s=>s.page=321,
  ]){
    const s=structuredClone(good);corrupt(s);assert.throws(()=>verifyHoloCheckboxState(s,options));
  }
  for(const side of ['top','right','bottom','left']){
    const px=paint(good);px[side].fill(white);assert.throws(()=>verifyHoloCheckboxPixels(good,px),/physical|continuous/);
  }
  for(const corrupt of [
    p=>p.focus0[0]=white,p=>p.focus0[1]=white,p=>p.focus0[2]=black,p=>p.focus0[4]=black,p=>p.focus0[6]=white,
  ]){
    const p=paint(good);corrupt(p);assert.throws(()=>verifyHoloCheckboxPixels(good,p),/focus/);
  }
  const [ordinary]=fixture(false,false),pixels=paint(ordinary);pixels.focus0[2]=[21,37,47,255];
  assert.ok(verifyHoloCheckboxPixels(ordinary,pixels).focusRatio>=3,'ordinary opaque native ring tolerates measured backing variation');
});

test('Holo native SVG witness covers complete measured path and guard, requires physical glyph and exact restoration',()=>{
  const [s,options]=fixture(false,false),mark=verifyHoloCheckboxState(s,options);
  assert.deepEqual(holoGlyphClip(s,mark),[42,204,16,12]);
  for(const mutation of [
    m=>m.path=[40,202,55,214],m=>m.width='invalid',m=>m.cap='square',m=>m.matrix=[0,0,0,0],
  ]){
    const m=structuredClone(mark);mutation(m);assert.throws(()=>holoGlyphClip(s,m));
  }
  const w=5,h=5,quiet=Array.from({length:w*h},()=>fill.slice()),before=quiet.map((p,i)=>[6,7,8,12].includes(i)?ink.slice():p.slice());
  assert.equal(verifyHoloGlyphPixels(before,quiet,structuredClone(before),w,h,fill,ink).glyphPixels,4);
  const guard=structuredClone(before);guard[0]=ink.slice();
  const unrelated=structuredClone(before);unrelated[12]=[255,0,0,255];
  const restored=structuredClone(before);restored[12]=fill.slice();
  const dirty=structuredClone(quiet);dirty[12]=white.slice();
  const transparent=structuredClone(before);transparent[12][3]=0;
  assert.throws(()=>verifyHoloGlyphPixels(quiet,quiet,quiet,w,h,fill,ink),/contrasting/);
  assert.throws(()=>verifyHoloGlyphPixels(guard,quiet,guard,w,h,fill,ink),/guard/);
  assert.throws(()=>verifyHoloGlyphPixels(unrelated,quiet,unrelated,w,h,fill,ink),/unrelated/);
  assert.throws(()=>verifyHoloGlyphPixels(before,quiet,restored,w,h,fill,ink),/restored/);
  assert.throws(()=>verifyHoloGlyphPixels(before,dirty,before,w,h,fill,ink),/quiet/);
  assert.throws(()=>verifyHoloGlyphPixels(transparent,quiet,transparent,w,h,fill,ink),/opaque/);
});

test('native Holo mixed hidden proxy recognizes only the initial Radix mount and requires actual post-transition reset',()=>{
  const [mounted,ordinary]=fixture(false,true);
  Object.assign(mounted,{width:1440,variant:'default',reduced:false,transition:'background-color'});
  const options={...ordinary,width:1440,variant:'default',reduced:false};
  mounted.rows[1].mixed=false;
  mounted.events=[[ids[0],' ',true]];
  assert.equal(verifyHoloCheckboxState(mounted,{...options,initialMixedProxy:true}).kind,'minus');
  assert.throws(()=>verifyHoloCheckboxState(mounted,options),/native aria\/proxy state/);
  const wrongInitial=structuredClone(mounted);wrongInitial.rows[1].mixed=true;
  assert.throws(()=>verifyHoloCheckboxState(wrongInitial,{...options,initialMixedProxy:true}),/native aria\/proxy state/);
  const afterFirstMixed=structuredClone(wrongInitial);
  afterFirstMixed.events.push([ids[1],' ',true],[ids[1],' ',true]);
  assert.equal(verifyHoloCheckboxState(afterFirstMixed,options).kind,'minus');
  assert.throws(()=>verifyHoloCheckboxState(afterFirstMixed,{...options,initialMixedProxy:true}),/precede trusted mixed activation/);
  const missingReset=structuredClone(afterFirstMixed);missingReset.rows[1].mixed=false;
  assert.throws(()=>verifyHoloCheckboxState(missingReset,options),/native aria\/proxy state/);
  const narrow=structuredClone(mounted);narrow.width=320;
  assert.throws(()=>verifyHoloCheckboxState(narrow,{...options,width:320,initialMixedProxy:true}),/first mounted mixed proxy lifecycle only/);
  const fakeMixed=structuredClone(mounted);fakeMixed.rows[1].aria='true';
  assert.throws(()=>verifyHoloCheckboxState(fakeMixed,{...options,initialMixedProxy:true}),/native aria\/proxy state/);
  const submittedMixed=structuredClone(mounted);submittedMixed.data.push(['holo-mixed','yes']);
  assert.throws(()=>verifyHoloCheckboxState(submittedMixed,{...options,initialMixedProxy:true}),/FormData/);
});

test('Holo glyph failure diagnostic retains original guard exception, original/quiet/restored pixels and exact geometry',async()=>{
  const [s,options]=fixture(false,false),mark=verifyHoloCheckboxState(s,options),clip=[100,200,5,5],w=5,h=5;
  const quiet=Array.from({length:w*h},()=>fill.slice());
  const before=quiet.map((p,i)=>[6,7,8,12].includes(i)?ink.slice():p.slice());
  const restored=structuredClone(before),post={glyph:{matrix:[2/3,0,0,2/3,100,200],filter:'none',strokeWidth:'3px',strokeLinecap:'round'}};
  let probes=0,reports=0,seen;
  const inspect=async()=>{probes++;return post;};
  const report=(receipt,error)=>{reports++;seen={receipt,error};};
  assert.equal((await verifyHoloGlyphCapture(s,mark,clip,before,quiet,restored,inspect,report)).glyphPixels,4);
  assert.deepEqual([probes,reports],[0,0],'successful physical witness performs no diagnostic work');
  // The actual corrected hosted checked crop reported this guard color
  // against cyan. Coordinate here is a controlled fixture, not a real receipt.
  const bad=structuredClone(before);bad[4]=[1,186,216,255];
  const badRestored=structuredClone(bad);
  await assert.rejects(verifyHoloGlyphCapture(s,mark,clip,bad,quiet,badRestored,inspect,report),e=>e===seen.error&&/unchanged one-pixel guard/.test(e.message));
  assert.deepEqual([probes,reports],[1,1]);
  assert.deepEqual(seen.receipt.guard,[{index:4,crop:[4,0],point:[104,200],before:bad[4],quiet:quiet[4],restored:badRestored[4]}]);
  assert.deepEqual([seen.receipt.state,seen.receipt.mark,seen.receipt.restoredDom],[s,mark,post]);
  assert.deepEqual([seen.receipt.before,seen.receipt.quiet,seen.receipt.restored],[bad,quiet,badRestored]);
  let original;
  await assert.rejects(verifyHoloGlyphCapture(s,mark,clip,bad,quiet,badRestored,async()=>{throw Error('missing probe');},(receipt,error)=>{
    original=error;assert.match(receipt.restoredDom.unavailable,/missing probe/);throw Error('failed reporter');
  }),e=>e===original&&/unchanged one-pixel guard/.test(e.message));
  const moved=structuredClone(before);moved[12]=fill.slice();
  await assert.rejects(verifyHoloGlyphCapture(s,mark,clip,before,quiet,moved,inspect,report),e=>e===seen.error&&/exact restored native Holo glyph/.test(e.message));
  assert.deepEqual(seen.receipt.restored,moved);
});

test('Holo measured fractional native SVG raster envelope retains a real outer guard',()=>{
  const [s,options]=fixture(false,false),mark=structuredClone(verifyHoloCheckboxState(s,options));
  // Exact actual failure receipt: native layout origin is fractional while the
  // physical 1440px checkmark raster snaps horizontally to its floor cell.
  Object.assign(s,{width:1440,box:[1162.390625,496,1182.390625,516]});
  Object.assign(mark,{box:[1164.390625,498,1180.390625,514],
    path:[1167.0572509765625,502,1177.7239990234375,509.3333435058594],
    matrix:[2/3,0,0,2/3],origin:[1164.390625,498]});
  const clip=holoGlyphClip(s,mark);
  assert.deepEqual(clip,[1164,500,17,12],'whole conservative native stroke envelope plus strict outer guard');
  // Original 15×12 actual crop pixels; quiet was uniformly opaque cyan, and
  // restored matched original exactly. Sparse data below are the 51 changed
  // original samples. The extra outer columns in this fixture are synthetic
  // quiet pixels only; ordinary browser acceptance must measure them afresh.
  const captured=[[25,[0,220,254,255]],[26,[5,102,119,255]],[27,[9,30,39,255]],[28,[1,188,218,255]],[40,[5,98,115,255]],[41,[10,14,20,255]],[42,[9,16,22,255]],[43,[1,189,219,255]],[54,[5,99,116,255]],[55,[10,14,20,255]],[56,[9,18,24,255]],[57,[2,160,185,255]],[68,[5,99,116,255]],[69,[10,14,20,255]],[70,[9,18,24,255]],[71,[2,164,191,255]],[75,[1,186,216,255]],[76,[9,30,39,255]],[77,[5,102,120,255]],[82,[5,107,126,255]],[83,[10,14,20,255]],[84,[9,19,25,255]],[85,[2,162,189,255]],[90,[1,187,217,255]],[91,[9,16,22,255]],[92,[10,14,20,255]],[93,[5,104,123,255]],[96,[5,114,133,255]],[97,[10,14,20,255]],[98,[9,20,27,255]],[99,[2,167,194,255]],[106,[2,160,185,255]],[107,[9,18,24,255]],[108,[10,14,20,255]],[109,[5,116,136,255]],[110,[4,118,138,255]],[111,[10,14,20,255]],[112,[9,19,26,255]],[113,[2,168,196,255]],[122,[2,162,189,255]],[123,[9,20,27,255]],[124,[10,14,20,255]],[125,[10,14,20,255]],[126,[9,22,29,255]],[127,[2,171,198,255]],[138,[2,167,194,255]],[139,[9,20,27,255]],[140,[9,20,27,255]],[141,[2,170,197,255]],[154,[1,182,211,255]],[155,[1,185,215,255]]];
  const oldQuiet=Array.from({length:180},()=>fill.slice()),oldBefore=structuredClone(oldQuiet);
  for(const [index,rgba] of captured)oldBefore[index]=rgba;
  assert.deepEqual(oldBefore[75],[1,186,216,255]);assert.deepEqual(oldBefore[90],[1,187,217,255]);
  assert.throws(()=>verifyHoloGlyphPixels(oldBefore,oldQuiet,oldBefore,15,12,fill,ink),/unchanged one-pixel guard/);
  const [x,y,w,h]=clip,quiet=Array.from({length:w*h},()=>fill.slice()),before=structuredClone(quiet);
  for(let i=0;i<oldBefore.length;i++){
    const px=1165+i%15,py=500+Math.floor(i/15),col=px-x,row=py-y;
    assert.ok(col>0&&col<w-1&&row>=0&&row<h);
    before[row*w+col]=oldBefore[i].slice();
  }
  const proof=verifyHoloGlyphPixels(before,quiet,structuredClone(before),w,h,fill,ink);
  assert.equal(proof.glyphPixels,34);assert.ok(proof.glyphContrast>=3);
  for(const index of [5*w,6*w+w-1,2,w*(h-1)+5]){
    const guard=structuredClone(before);guard[index]=[1,186,216,255];
    assert.throws(()=>verifyHoloGlyphPixels(guard,quiet,guard,w,h,fill,ink),/unchanged one-pixel guard/);
  }
  const unrelated=structuredClone(before);unrelated[4*w+8]=[255,0,0,255];
  assert.throws(()=>verifyHoloGlyphPixels(unrelated,quiet,unrelated,w,h,fill,ink),/unrelated/);
  const restored=structuredClone(before);restored[5*w+1]=fill.slice();
  assert.throws(()=>verifyHoloGlyphPixels(before,quiet,restored,w,h,fill,ink),/restored/);
  assert.throws(()=>verifyHoloGlyphPixels(quiet,quiet,quiet,w,h,fill,ink),/contrasting/);
  for(const mutate of [
    m=>m.origin=[1164.5,498],m=>m.origin=[NaN,498],m=>m.matrix=[2/3,.1,0,2/3],
    m=>m.matrix=[-.5,0,0,2/3],m=>m.matrix=[.5,0,0,2/3],m=>m.cap='square',
    m=>m.join='miter',m=>m.viewBox='0 0 12 12',m=>m.vectorEffect='unexpected',
    m=>m.path=[1164.4,502,1177.72,509.33],
  ]){
    const bad=structuredClone(mark);mutate(bad);assert.throws(()=>holoGlyphClip(s,bad));
  }
  assert.throws(()=>holoGlyphClip({...s,dpr:2},mark),/DPR1/);
  assert.throws(()=>holoGlyphClip({...s,box:[1163.4,496,1181.39,516]},mark),/guard inside flat backing/);
});
