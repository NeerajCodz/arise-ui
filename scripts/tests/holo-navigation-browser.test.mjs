import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { verifyHoloNavigationPaint, verifyHoloChevronMotion, assertHoloNavActivation, assertHoloNavEscapeReceipt } from '../holo-navigation-browser.mjs';

const cyan=[0,221,255,255],dark=[10,14,20,255],quiet=[25,49,59,255],white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],highlightPaint=[55,51,109,255];
const fixture=({width=1440,open=true,forced=false,reduced=false,nativeType}={})=>{
  const back=forced?white:quiet,source=forced?highlight:cyan,ink=forced?white:dark,fill=forced?highlightPaint:cyan;
  const settings={width,open,forced,reduced,...(nativeType?{nativeType}:{})};
  const s={same:true,events:[],motion:[],native:['BUTTON',nativeType??null,nativeType??'submit','BUTTON',false,0,String(open),open?'open':'closed','Products'],root:['NAV','horizontal'],
    linked:'nav-content',content:open?['nav-content',true,true,['/products','/featured']]:null,active:'trigger',focus:true,hit:true,variant:'primary',effects:false,unobscured:true,width,height:900,page:width,dpr:1,
    forced,reduced,bounds:[40,100,176,136],text:[56,110,130,126],icon:[143,112,155,124],palette:cyan,system:{Canvas:white,ButtonFace:white,ButtonText:black,Highlight:highlight,HighlightText:white},
    fill:source,ink,glyph:ink,radius:[0,0,0,0].map(n=>n+'px'),outline:['solid','2px','2px',source],adjust:forced?'none':'auto',
    chevron:['svg','true','false',open?'180deg':'none','all','0s'],pending:false};
  const p={fill:[fill,fill],glyph:[...Array(14).fill(ink),...Array(90).fill(fill)],
    focus:Array.from({length:2},()=>({samples:[back,back,fill,fill,back,back],quiet:[back,back]}))};
  return structuredClone({s,p,after:structuredClone(s),settings});
};
const verify=f=>verifyHoloNavigationPaint(f.s,f.p,f.after,f.settings);

test('Holo Navigation original native paint accepts focused closed/open cyan, narrow static and forced source-over roles',()=>{
  for(const settings of [{open:false},{open:true},{width:320,open:true,reduced:true},{width:320,open:true,reduced:true,forced:true}]){
    const result=verify(fixture(settings));
    assert.ok(result.glyph>=4.5&&result.focus>=3&&result.legible===14);
    if(settings.forced)assert.equal(result.focus,11.31);
  }
});

test('Holo Navigation physical oracle rejects substituted native identity, open state, geometry, glyph, outline gap and system role',()=>{
  const adversaries=[
    f=>{f.s.same=false;f.after.same=false;},f=>{f.s.native[1]='button';f.after.native=f.s.native;},
    f=>{f.s.native[6]='false';f.after.native=f.s.native;},f=>{f.s.content[3][0]='/other';f.after.content=f.s.content;},
    f=>{f.s.root[0]='DIV';f.after.root=f.s.root;},f=>{f.s.focus=false;f.after.focus=false;},
    f=>{f.s.hit=false;f.after.hit=false;},f=>{f.s.effects=true;f.after.effects=true;},
    f=>{f.s.unobscured=false;f.after.unobscured=false;},f=>{f.s.bounds[3]=139;f.after.bounds=f.s.bounds;},
    f=>{f.s.radius[0]='3px';f.after.radius=f.s.radius;},f=>{f.s.chevron[3]='none';f.after.chevron=f.s.chevron;},
    f=>{f.s.ink=black;f.s.glyph=black;f.after.ink=black;f.after.glyph=black;},
    f=>{f.s.outline[3]=black;f.after.outline=f.s.outline;},f=>{f.s.adjust='auto';f.after.adjust='auto';},
    f=>{f.s.pending=true;f.after.pending=true;},f=>{f.after.bounds[0]++;},
    f=>{f.p.fill[0]=black;},f=>{f.p.fill[1]=highlight;},
    f=>{f.p.glyph=Array(100).fill(highlightPaint);},f=>{f.p.focus[0].samples[2]=white;},
    f=>{f.p.focus[0].samples[4]=highlightPaint;},f=>{f.p.focus[0].samples[3]=white;f.p.focus[0].samples[4]=highlightPaint;},
    f=>{f.p.focus[1].samples[4]=black;},f=>{f.p.focus[1].quiet[0]=quiet;},
    f=>{f.p.focus[0].samples[3]=highlight;},f=>{f.p.focus[0].samples.pop();}
  ];
  for(const [i,mutate] of adversaries.entries()){
    const f=fixture({width:320,open:true,reduced:true,forced:true});mutate(f);assert.throws(()=>verify(f),undefined,'adverse Holo original receipt '+i);
  }
});

test('Holo native motion requires actual trusted finite rotation, and reduced/forced remain static',()=>{
  const base={same:true,effects:true,forced:false,reduced:false,pending:false,native:['BUTTON',null,'submit','BUTTON',false,0,'true','open','Products'],
    chevron:['svg','true','false','180deg','transform, translate, scale, rotate','0.2s'],motion:[['transitionrun','rotate',true,0],['transitionend','rotate',true,.2]]};
  assert.doesNotThrow(()=>verifyHoloChevronMotion(base));
  for(const modes of [{reduced:true},{forced:true,reduced:true}]){
    const quiet={...base,...modes,chevron:['svg','true','false','180deg','none','0s']};
    assert.doesNotThrow(()=>verifyHoloChevronMotion(quiet,modes));
    assert.throws(()=>verifyHoloChevronMotion({...quiet,chevron:base.chevron},modes));
  }
  for(const mutate of [x=>{x.motion=[];},x=>{x.motion[1][2]=false;},x=>{x.motion[1][1]='transform';},x=>{x.motion[1][3]=.4;},x=>{x.pending=true;},x=>{x.chevron[3]='0deg';},x=>{x.chevron[5]='.4s';}]){
    const bad=structuredClone(base);mutate(bad);assert.throws(()=>verifyHoloChevronMotion(bad));
  }
});

test('Holo native trusted key activation and linked content Escape reject synthetic, stale or reversed events',()=>{
  const enter=[['keydown','Enter',true,'trigger'],['click',null,true,'trigger']],space=[['keydown',' ',true,'trigger'],['click',null,true,'trigger']];
  assert.doesNotThrow(()=>assertHoloNavActivation(enter,'Enter'));assert.doesNotThrow(()=>assertHoloNavActivation(space,' '));
  for(const bad of [[...enter].reverse(),[enter[0]],[['keydown','Enter',false,'trigger'],enter[1]],[enter[0],['click',null,false,'trigger']],[enter[0],['click',null,true,'/products']]])assert.throws(()=>assertHoloNavActivation(bad,'Enter'));
  const escape=[['keydown','ArrowDown',true,'trigger'],['keydown','Escape',true,'/products']];
  assert.doesNotThrow(()=>assertHoloNavEscapeReceipt(escape));
  for(const bad of [[...escape].reverse(),[escape[0]],[['keydown','ArrowDown',false,'trigger'],escape[1]],[escape[0],['keydown','Escape',true,'/featured']]])assert.throws(()=>assertHoloNavEscapeReceipt(bad));
});


test('Holo native typed focus receipt preserves explicit HTML type without weakening omitted identity',()=>{
  for(const nativeType of ['button','submit','reset']){
    const f=fixture({width:320,reduced:true,forced:true,nativeType});
    assert.ok(verify(f).glyph>=4.5);
    for(const mutate of [
      x=>{x.s.native[1]=null;x.after.native=x.s.native;},
      x=>{x.s.native[2]=nativeType==='submit'?'button':'submit';x.after.native=x.s.native;},
      x=>{delete x.settings.nativeType;},
    ]){const bad=structuredClone(f);mutate(bad);assert.throws(()=>verify(bad));}
  }
  const omitted=fixture({open:false});assert.ok(verify(omitted).focus>=3);
  omitted.settings.nativeType='button';assert.throws(()=>verify(omitted));
});

import * as diagnostic from '../holo-navigation-browser.mjs';

const closedFocusFault=()=>{
  const f=fixture({open:false});
  // The original cyan core remains exact and contiguous, but an inward
  // neighbor is too bright to satisfy the original strict contrast floor.
  f.p.focus[0].samples[4]=[0,185,220,255];
  const points={focus:[
    {samples:[[108,94],[108,95],[108,96],[108,97],[108,98],[108,99]],quiet:[[108,92],[108,93]]},
    {samples:[[34,118],[35,118],[36,118],[37,118],[38,118],[39,118]],quiet:[[32,118],[33,118]]},
  ]};
  let original;
  try{verify(f);}catch(error){original=error;}
  assert.ok(original instanceof assert.AssertionError);
  assert.equal(original.message,'actual independent native outline/backing and gap contrast');
  return {f,points,original};
};

test('Holo failure-only contrast diagnostic preserves the exact original throw and records original focus coordinates and all physical pair contrasts',()=>{
  const {f,points,original}=closedFocusFault(),logged=[];
  assert.equal(typeof diagnostic.rethrowHoloNavigationFocusContrastFailure,'function','missing failure-only original PNG diagnostic');
  assert.throws(()=>diagnostic.rethrowHoloNavigationFocusContrastFailure(original,f.s,f.p,f.after,f.settings,points,value=>logged.push(value)),error=>error===original);
  assert.equal(logged.length,1);
  const prefix='Holo Navigation original focus contrast failure: ';
  assert.ok(logged[0].startsWith(prefix));
  const receipt=JSON.parse(logged[0].slice(prefix.length));
  assert.deepEqual(receipt.settings,f.settings);
  assert.deepEqual(receipt.native.bounds,f.s.bounds);
  assert.deepEqual(receipt.native.outline,f.s.outline);
  assert.deepEqual(receipt.native.palette,f.s.palette);
  assert.deepEqual(receipt.native.system,f.s.system);
  assert.equal(receipt.sameNativeState,true);
  assert.deepEqual(receipt.rows.map(row=>row.scan),['top','left']);
  for(const [i,row] of receipt.rows.entries()){
    assert.deepEqual(row.samples,points.focus[i].samples.map((point,j)=>({point,pixel:f.p.focus[i].samples[j]})));
    assert.deepEqual(row.quiet,points.focus[i].quiet.map((point,j)=>({point,pixel:f.p.focus[i].quiet[j]})));
    assert.deepEqual(row.matches,[2,3]);
    assert.deepEqual(row.gapIndices,[4,5]);
    assert.equal(row.pairs.length,8);
    assert.ok(row.pairs.every(pair=>typeof pair.contrast==='number'&&pair.contrast>=1));
  }
  assert.ok(receipt.rows[0].minimumContrast<3&&receipt.rows[1].minimumContrast>=3);
  assert.deepEqual(receipt.rows[0].pairs[0].ink,{point:[108,96],pixel:cyan});
  assert.deepEqual(receipt.rows[0].pairs[0].backing,{point:[108,98],pixel:[0,185,220,255]});
});

test('Holo contrast diagnostic does not displace the real error or emit a fabricated receipt',()=>{
  assert.equal(typeof diagnostic.rethrowHoloNavigationFocusContrastFailure,'function','missing failure-only original PNG diagnostic');
  const mutators=[
    x=>{x.original=new Error(x.original.message);},
    x=>{x.f.settings.width=320;},
    x=>{x.f.settings.open=true;},
    x=>{x.f.settings.forced=true;},
    x=>{x.f.settings.reduced=true;},
    x=>{x.f.settings.nativeType='button';},
    x=>{x.f.after.native[6]='true';},
    x=>{x.points.focus[0].samples[0][1]--;},
    x=>{x.f.p.focus[0].samples[4][3]=204;},
    x=>{x.f.p.focus[0].samples[4]=quiet;},
    x=>{x.f.p.focus[0].samples[2]=quiet;},
  ];
  for(const mutate of mutators){
    const x=closedFocusFault(),logged=[];mutate(x);
    assert.throws(()=>diagnostic.rethrowHoloNavigationFocusContrastFailure(x.original,x.f.s,x.f.p,x.f.after,x.f.settings,x.points,value=>logged.push(value)),error=>error===x.original);
    assert.deepEqual(logged,[]);
  }
  const {f,points,original}=closedFocusFault();
  assert.throws(()=>diagnostic.rethrowHoloNavigationFocusContrastFailure(original,f.s,f.p,f.after,f.settings,points,()=>{throw new Error('logger failed');}),error=>error===original);
});

const adjacentFocusFault=()=>{
  // Report-shaped control: exact original focus rows and native geometry from
  // normal PR 116 run 53238155319. Existing synthetic glyph/fill controls are
  // deliberately not represented as a second mounted browser receipt.
  const f=fixture({open:false});
  f.s.bounds=[183.84375,487.5,296.9375,523.5];
  f.s.text=[199.84375,496.5,264.9375,514.5];
  f.s.icon=[268.9375,500.5,280.9375,512.5];
  f.s.linked='radix-_r_2aq_-content-radix-_r_2ar_';
  f.s.system={Canvas:white,ButtonFace:[239,239,239,255],ButtonText:black,Highlight:[0,65,198,204],HighlightText:white};
  f.after=structuredClone(f.s);
  const backing=[28,28,34,255],bright=[143,236,255,255],edge=[26,38,47,255];
  f.p.focus=[
    {samples:[backing,backing,backing,cyan,cyan,backing,backing],quiet:[bright,edge]},
    {samples:[backing,backing,backing,cyan,cyan,backing,backing],quiet:[backing,backing]},
  ];
  const points={focus:[
    {samples:Array.from({length:7},(_,i)=>[240,481+i]),quiet:[[240,479],[240,480]]},
    {samples:Array.from({length:7},(_,i)=>[177+i,505]),quiet:[[175,505],[176,505]]},
  ]};
  let original;
  try{verify(f);}catch(error){original=error;}
  assert.equal(original.message,'actual independent native outline/backing and gap contrast');
  // Hypothetical adjacent DOM fixture for exercising the read/containment logic;
  // the original native toggle's rect/style/hit stack were not yet measured.
  const toggle={identity:['BUTTON','button','button',false,'false'],preceding:true,bounds:[174,455.5,307,479.5],
    border:['solid','1px','rgb(143, 236, 255)'],fill:'rgb(28, 28, 34)',color:'rgb(143, 236, 255)',
    outline:['none','0px','0px','rgb(143, 236, 255)'],paint:['1','none','none','none','visible','block','none','auto']};
  const native={same:true,identity:f.s.native,root:f.s.root,linked:f.s.linked,bounds:f.s.bounds,icon:f.s.icon,
    focus:f.s.focus,events:f.s.events,motion:f.s.motion,pending:f.s.pending,viewport:[1440,900,1],media:[false,false]};
  const measured={native,toggle,layout:['flex','column','8px','8px'],points:points.focus[0].quiet.map(point=>({point,
    at:point,center:point.map(v=>v+.5),atStack:['toggle:BUTTON','parent:DIV'],centerStack:['parent:DIV']}))};
  return {f,points,original,measured:structuredClone(measured)};
};

test('Holo adjacent-toggle diagnostic uses only the failed original top quiet coordinates and retains the original assertion',async()=>{
  assert.equal(typeof diagnostic.rethrowHoloNavigationAdjacentFocusFailure,'function','missing failure-only adjacent toggle diagnostic');
  const {f,points,original,measured}=adjacentFocusFault(),reads=[],logs=[];
  await assert.rejects(()=>diagnostic.rethrowHoloNavigationAdjacentFocusFailure(original,f.s,f.p,f.after,f.settings,points,
    async coords=>{reads.push(coords);return measured;},value=>logs.push(value)),error=>error===original);
  assert.deepEqual(reads,[[[240,479],[240,480]]]);
  assert.equal(logs.length,2);
  const prefix='Holo Navigation adjacent toggle focus failure: ';
  assert.ok(logs[0].startsWith(prefix));
  const receipt=JSON.parse(logs[0].slice(prefix.length));
  assert.deepEqual(receipt.quiet,[{point:[240,479],pixel:[143,236,255,255]},{point:[240,480],pixel:[26,38,47,255]}]);
  assert.deepEqual(receipt.measured,measured);
  assert.ok(receipt.minimumContrast<3);
  assert.ok(logs[1].startsWith('Holo Navigation original focus contrast failure: '));
});

test('Holo adjacent-toggle failure probe is skipped outside its exact original failure and never replaces the original assertion',async()=>{
  assert.equal(typeof diagnostic.rethrowHoloNavigationAdjacentFocusFailure,'function','missing failure-only adjacent toggle diagnostic');
  for(const mutate of [
    x=>x.f.settings.width=320,
    x=>x.f.settings.forced=true,
    x=>x.f.settings.reduced=true,
    x=>x.f.settings.open=true,
    x=>x.f.settings.nativeType='button',
    x=>x.f.after.bounds[1]++,
    x=>x.points.focus[0].quiet[0][1]++,
    x=>x.f.p.focus[0].quiet[0]=[28,28,34,255],
    x=>x.f.p.focus[0].samples[5]=[143,236,255,255],
    x=>x.f.p.focus[1].quiet[0]=[143,236,255,255],
    x=>x.f.p.focus[1].samples[3]=[28,28,34,255],
    x=>x.original=new Error(x.original.message),
  ]){
    const x=adjacentFocusFault(),reads=[],logs=[];mutate(x);
    await assert.rejects(()=>diagnostic.rethrowHoloNavigationAdjacentFocusFailure(x.original,x.f.s,x.f.p,x.f.after,x.f.settings,x.points,
      async coords=>{reads.push(coords);return x.measured;},value=>logs.push(value)),error=>error===x.original);
    assert.deepEqual(reads,[]);assert.ok(!logs.some(value=>value.startsWith('Holo Navigation adjacent toggle')));
  }
  for(const mutate of [
    x=>x.measured.native.same=false,
    x=>x.measured.native.bounds[0]++,
    x=>x.measured.native.identity[6]='true',
    x=>x.measured.native.focus=false,
    x=>x.measured.toggle.preceding=false,
    x=>x.measured.toggle.identity[0]='DIV',
    x=>x.measured.toggle.bounds[3]=NaN,
    x=>x.measured.points[0].point=[240,478],
    x=>x.measured.points[0].center=[240,479],
    x=>x.measured.points[0].atStack=[],
    x=>x.measured.points[0].centerStack=[],
    x=>x.measured=null,
  ]){
    const x=adjacentFocusFault(),logs=[];mutate(x);
    await assert.rejects(()=>diagnostic.rethrowHoloNavigationAdjacentFocusFailure(x.original,x.f.s,x.f.p,x.f.after,x.f.settings,x.points,
      async()=>x.measured,value=>logs.push(value)),error=>error===x.original);
    assert.equal(logs.length,1);assert.ok(logs[0].startsWith('Holo Navigation original focus contrast failure: '));
  }
  const x=adjacentFocusFault();
  const logs=[];
  await assert.rejects(()=>diagnostic.rethrowHoloNavigationAdjacentFocusFailure(x.original,x.f.s,x.f.p,x.f.after,x.f.settings,x.points,
    async()=>{throw Error('DOM reader failed');},value=>logs.push(value)),error=>error===x.original);
  assert.equal(logs.length,1);
  await assert.rejects(()=>diagnostic.rethrowHoloNavigationAdjacentFocusFailure(x.original,x.f.s,x.f.p,x.f.after,x.f.settings,x.points,
    async()=>x.measured,()=>{throw Error('logger failed');}),error=>error===x.original);
});

test('Holo adjacent-toggle DOM reader is read-only, native-leased, and measures the exact original integer and cell-center hit stacks',()=>{
  assert.equal(typeof diagnostic.readHoloNavigationAdjacentToggle,'function','missing bounded DOM-only adjacent toggle reader');
  const {f,points}=adjacentFocusFault(),calls=[];
  class Element {
    constructor(tag,rect,attrs={},dataset={}){this.tagName=tag;this.rect=rect;this.attrs=attrs;this.dataset=dataset;}
    getAttribute(name){return this.attrs[name]??null;}
    getBoundingClientRect(){const [left,top,right,bottom]=this.rect; return {left,top,right,bottom};}
    matches(selector){return selector===':focus-visible'&&this.tagName==='BUTTON'&&this===host;}
    contains(node){for(let el=node;el;el=el.parentElement)if(el===this)return true;return false;}
    getAnimations(){return [];}
  }
  class Button extends Element{constructor(rect,attrs,dataset,type){super('BUTTON',rect,attrs,dataset);this.type=type;this.disabled=false;this.tabIndex=0;}}
  class SVG extends Element{}
  const host=new Button(f.s.bounds,{'aria-controls':f.s.linked,'aria-expanded':'false'},{holoNavigationRef:'BUTTON',state:'closed'},'submit');
  host.textContent='Products';
  const icon=new SVG('svg',f.s.icon);
  const root=new Element('NAV',[130,487.5,360,523.5],{},{orientation:'horizontal'});
  const toggle=new Button([174,455.5,307,479.5],{type:'button','aria-pressed':'false'},{holoNavigationTypeToggle:''},'button');
  const parent=new Element('DIV',[80,455.5,400,523.5]);
  const other=new Element('SECTION',[0,0,1440,900]);
  host.querySelector=()=>icon;host.closest=()=>root;host.parentElement=root;icon.parentElement=host;root.parentElement=parent;toggle.parentElement=parent;parent.parentElement=other;
  root.previousElementSibling=toggle;
  const styles=new Map([
    [toggle,{borderBottomStyle:'solid',borderBottomWidth:'1px',borderBottomColor:'rgb(143, 236, 255)',backgroundColor:'rgb(28, 28, 34)',color:'rgb(143, 236, 255)',
      outlineStyle:'none',outlineWidth:'0px',outlineOffset:'0px',outlineColor:'rgb(143, 236, 255)',opacity:'1',filter:'none',boxShadow:'none',transform:'none',visibility:'visible',display:'block',backgroundImage:'none',pointerEvents:'auto'}],
    [parent,{display:'flex',flexDirection:'column',rowGap:'8px',columnGap:'8px'}],
  ]);
  const lease={host,icon,root,events:[],motion:[]};
  const context={HTMLButtonElement:Button,SVGElement:SVG,HTMLElement:Element,window:{native:lease},innerWidth:1440,innerHeight:900,devicePixelRatio:1,
    matchMedia:()=>({matches:false}),getComputedStyle:el=>styles.get(el),
    document:{activeElement:host,querySelector:sel=>sel==='host'?host:sel==='toggle'?toggle:null,
      elementsFromPoint:(x,y)=>{calls.push([x,y]);return y<479.5?[toggle,parent,other]:[parent,other];}}};
  for(const node of [host,icon,root,toggle,parent,other])Object.freeze(node);
  Object.freeze(lease);Object.freeze(context.document);
  const run=ctx=>runInNewContext('('+diagnostic.readHoloNavigationAdjacentToggle.toString()+')("host","toggle","native",'+JSON.stringify(points.focus[0].quiet)+')',ctx);
  const measured=JSON.parse(JSON.stringify(run(context)));
  assert.deepEqual(calls,[[240,479],[240.5,479.5],[240,480],[240.5,480.5]]);
  assert.deepEqual(measured.native.bounds,f.s.bounds);assert.equal(measured.native.same,true);assert.equal(measured.native.focus,true);
  assert.deepEqual(measured.toggle.bounds,[174,455.5,307,479.5]);assert.equal(measured.toggle.preceding,true);
  assert.deepEqual(measured.toggle.border,['solid','1px','rgb(143, 236, 255)']);assert.deepEqual(measured.layout,['flex','column','8px','8px']);
  assert.deepEqual(measured.points[0].atStack,['toggle:BUTTON','parent:DIV','other:SECTION']);
  assert.deepEqual(measured.points[0].centerStack,['parent:DIV','other:SECTION']);
  assert.equal(run({...context,window:{native:{...lease,host:toggle}}}),null);
  assert.equal(run({...context,document:{...context.document,querySelector:sel=>sel==='host'?host:sel==='toggle'?other:null}}),null);
});
