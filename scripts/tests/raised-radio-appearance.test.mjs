import assert from 'node:assert/strict';
import test from 'node:test';
import * as raisedTransitions from '../raised-radio-browser.mjs';
import { assertRaisedRadioPaint, assertRaisedPress, assertRaisedRadioPaintWithRimReceipt, probesFor, waitForRaisedNativeRadio } from '../raised-radio-browser.mjs';

const blue=[6,182,212,255],grey=[100,116,139,255],rim=[148,163,184,255],cyanRim=[8,145,178,255];
const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],composite=[55,51,109,255],back=[25,49,59,255];
const copy=structuredClone;
const shadow=(d=2)=>'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(4, 6, 16) '+d+'px '+d+'px 0px 0px';
function fixture({width=1440,selected='option1',variant='default',reduced=false,forced=false}={}){
  const settings={width,selected,variant,reduced,forced};
  const accent=variant==='default'?grey:blue, pair=variant==='default'?white:black,ring=variant==='default'?rim:cyanRim,edge=forced?black:ring;
  const rows=['option1','locked','option2'].map((value,i)=>{
    const checked=value===selected,disabled=i===1,t=30+30*i;
    return {id:['r1-raised','locked-raised','r2-raised'][i],tag:'BUTTON',type:'button',role:'radio',value,checked:String(checked),state:checked?'checked':'unchecked',disabled,ref:'BUTTON',linked:true,group:true,form:true,same:true,proxy:true,
      focused:checked,focusVisible:checked,tab:checked?0:-1,active:false,hit:true,box:[40,t,60,t+20],markBox:checked?[45,t+5,55,t+15]:null,
      markFill:checked?(forced?black:pair):null,border:Array(4).fill('2px'),radius:Array(4).fill('4px'),clip:'none',
      outline:checked?['solid','2px','2px']:['none','0px','0px'],focusInk:forced?highlight:ring,
      edges:Array.from({length:4},()=>edge),background:forced?white:checked?accent:[0,0,0,0],ink:forced?black:checked?pair:accent,palette:[accent,pair,ring],
      translate:'none',shadow:forced?'none':shadow(),adjust:forced?'none':'auto',pending:false};
  });
  const s={width,height:720,page:width,dpr:1,scroll:[0,0],forced,reduced,group:'radiogroup',orientation:'vertical',required:'true',label:'raised preview choices',form:[['raised-choice',selected]],valid:true,system:[white,black,highlight,white],rows,keys:[]};
  const pixels=[rows[0],rows[2]].map(row=>{
    const checked=row.checked==='true',base=forced?white:back;
    return {edges:Array.from({length:4},()=>edge),adjacent:Array.from({length:4},()=>base),quiet:Array.from({length:3},()=>base),gap:[base,base],
      focus:checked?(forced?[composite,composite]:[ring,ring]):[base,base],mark:[checked?(forced?black:pair):base],face:[checked?(forced?white:accent):base]};
  });
  return {s,pixels,settings};
}
test('Raised original physical native receipt accepts both opaque variants, reduced and role-composited forced',()=>{
  for(const settings of [{},{width:320,variant:'primary',selected:'option2'},{width:320,variant:'primary',selected:'option2',reduced:true},{width:320,variant:'primary',selected:'option2',reduced:true,forced:true}]){
    const f=fixture(settings),res=assertRaisedRadioPaint(f.s,f.pixels,f.settings,copy(f.s));
    assert.equal(res.length,2);const selected=res.find(r=>r.value===f.settings.selected);assert.ok(selected.markContrast>=3&&selected.focusContrast>=3);
    if(settings.forced){assert.equal(selected.markContrast,21);assert.equal(selected.edgeContrast,21);assert.equal(selected.focusContrast,11.31);}
  }
});
test('Raised source-over, native roving/form, shape and original pair reject false physical receipts',()=>{
  const mutations=[
    f=>f.s.rows[2].same=false,f=>f.s.rows[2].tag='DIV',f=>f.s.rows[2].role='checkbox',f=>f.s.rows[2].proxy=false,f=>f.s.rows[2].linked=false,
    f=>f.s.rows[2].form=false,f=>f.s.rows[1].disabled=false,f=>f.s.rows[0].tab=0,f=>f.s.form=[['raised-choice','option1']],
    f=>f.s.rows[2].focusVisible=false,f=>f.s.rows[2].box=[40,90,63,110],f=>f.s.rows[2].radius[0]='0px',f=>f.s.rows[2].border[0]='1px',
    f=>f.s.rows[2].clip='polygon(0 0,100% 0,100% 100%)',f=>f.s.rows[2].markBox=null,f=>f.s.rows[2].markFill=white,
    f=>f.s.rows[2].markBox=[40,92,50,102],f=>f.s.rows[0].markBox=[45,35,55,45],f=>f.pixels[1].edges[0]=white,
    f=>f.pixels[1].mark[0]=white,f=>f.pixels[1].face[0]=black,f=>f.pixels[1].focus[0]=highlight,f=>f.pixels[1].focus[1]=black,
    f=>f.pixels[1].focus.pop(),f=>f.s.rows[2].focusInk=black,f=>f.pixels[1].gap[0]=black,f=>f.pixels[1].quiet[2]=back,
    f=>f.s.rows[2].shadow=shadow(),f=>f.s.rows[2].translate='1px 1px',f=>f.s.rows[2].adjust='auto',f=>f.s.page=321
  ];
  for(const [i,mutate] of mutations.entries()){
    const f=fixture({width:320,variant:'primary',selected:'option2',reduced:true,forced:true});mutate(f);
    assert.throws(()=>assertRaisedRadioPaint(f.s,f.pixels,f.settings,copy(f.s)),undefined,'adverse '+i);
  }
  const f=fixture(),after=copy(f.s);after.rows[0].box[0]+=1;
  assert.throws(()=>assertRaisedRadioPaint(f.s,f.pixels,f.settings,after),/same full native observation/);
});
test('Raised held ordinary native press requires exact 1px depth, reduced and forced stay quiet',()=>{
  const f=fixture(),before=f.s.rows[0],held={...before,active:true,translate:'1px 1px',box:before.box.map(x=>x+1),shadow:shadow(1)};
  assert.doesNotThrow(()=>assertRaisedPress(before,held,{}));
  assert.doesNotThrow(()=>assertRaisedPress(before,{...before,active:true},{reduced:true}));
  const forced={...before,shadow:'none'};assert.doesNotThrow(()=>assertRaisedPress(forced,{...forced,active:true},{forced:true,reduced:true}));
  for(const wrong of [{...held,same:false},{...held,active:false},{...held,box:before.box},{...held,shadow:shadow(2)},{...held,translate:'none'}])
    assert.throws(()=>assertRaisedPress(before,wrong,{}));
  assert.throws(()=>assertRaisedPress(before,held,{reduced:true}));
  assert.throws(()=>assertRaisedPress(forced,held,{forced:true,reduced:true}));
});

test('Raised failure-only rim receipt preserves the original assertion and original fractional PNG geometry',()=>{
  const f=fixture({width:320,variant:'primary',selected:'option2',reduced:true});
  f.s.rows[2].box=[40.25,90.5,60.25,110.5];
  f.s.rows[2].markBox=[45.25,95.5,55.25,105.5];
  f.pixels[1].adjacent[2]=cyanRim;
  const requests=[f.s.rows[0],f.s.rows[2]].map(row=>{
    const [l,t,r,b]=row.box,x=(l+r)/2,y=(t+b)/2,p=(x,y)=>[Math.floor(x),Math.floor(y)];
    return {edges:[p(l+1,y),p(x,t+1),p(r-1,y),p(x,b-1)],adjacent:[p(l-1,y),p(x,t-1),p(r,y),p(x,b)]};
  });
  const logs=[];
  assert.throws(()=>assertRaisedRadioPaintWithRimReceipt(f.s,f.pixels,f.settings,copy(f.s),requests,line=>logs.push(line)),
    error=>error.code==='ERR_ASSERTION'&&error.message.includes(' actual rim/backing contrast')&&error.stack.includes('assertRaisedRadioPaint'));
  assert.equal(logs.length,1);
  const receipt=JSON.parse(logs[0].slice('FAILURE RECEIPT: original Raised rim/backing '.length));
  assert.deepEqual([receipt.settings,receipt.before,receipt.after,receipt.requests,receipt.pixels],[f.settings,f.s,f.s,requests,f.pixels]);
  const right=receipt.rows[1].side[2];
  assert.deepEqual(right,{side:'right',edge:{rgba:cyanRim,point:[59,100],normalAxis:'x',pixelInterval:[59,60],hostInterval:[40.25,60.25],hostOverlap:1,fullyExterior:false},
    adjacent:{rgba:cyanRim,point:[60,100],normalAxis:'x',pixelInterval:[60,61],hostInterval:[40.25,60.25],hostOverlap:.25,fullyExterior:false},contrast:1});
  assert.deepEqual(receipt.rows[1].side.map(side=>side.side),['left','top','right','bottom']);
  assert.ok(receipt.rows[1].side[0].adjacent.fullyExterior);
  assert.throws(()=>assertRaisedRadioPaintWithRimReceipt(f.s,f.pixels,f.settings,copy(f.s),requests,()=>{throw Error('logger fault');}),/actual rim\/backing contrast/);
  const bad=fixture();bad.s.rows[0].same=false;
  assert.throws(()=>assertRaisedRadioPaintWithRimReceipt(bad.s,bad.pixels,bad.settings,copy(bad.s),requests,line=>logs.push(line)),/native host/);
  assert.equal(logs.length,1,'other strict assertions do not produce a rim failure receipt');
});

test('Raised rim backing samples use the closest fully exterior pixel cells without changing rim or focus probes',()=>{
  // The first two are the actual failed reduced-primary 320px native boxes.
  // Their old bottom samples overlapped the host by 0.59375px and read rim ink.
  for(const [box,expectedAdjacent] of [
    [[28,483.59375,48,503.59375],[[27,493],[38,482],[48,493],[38,504]]],
    [[28,539.59375,48,559.59375],[[27,549],[38,538],[48,549],[38,560]]],
    [[40.25,90.5,60.25,110.5],[[39,100],[50,89],[61,100],[50,111]]],
    [[40,90,60,110],[[39,100],[50,89],[60,100],[50,110]]],
  ]){
    const [l,t,r,b]=box,x=(l+r)/2,y=(t+b)/2,p=(x,y)=>[Math.floor(x),Math.floor(y)];
    const actual=probesFor({box});
    assert.deepEqual(actual.adjacent,expectedAdjacent,'nearest fully exterior adjacent backing on all four sides');
    for(const [k,point] of actual.adjacent.entries()){
      const axis=k%2,v=point[axis],low=box[axis],high=box[axis+2];
      assert.equal(Math.max(0,Math.min(high,v+1)-Math.max(low,v)),0,'backing cell never overlaps host');
    }
    assert.deepEqual({...actual,adjacent:undefined},{edges:[p(l+1,y),p(x,t+1),p(r-1,y),p(x,b-1)],
      adjacent:undefined,quiet:[p(l-6,y),p(l-7,y),p(l-5,y)],gap:[p(l-1,y),p(l-2,y)],
      focus:[p(l-3,y),p(l-4,y)],mark:[p(x,y)],face:[p(x+6,y)]},'all original rim, focus, mark and quiet coordinates unchanged');
  }
  // Synthetic adversarial receipts still exercise the same unchanged strict oracle;
  // no corrected real exterior RGB is known from the previous failed PNG.
  for(const [mutate,message] of [
    [f=>f.pixels[0].edges.pop(),/four actual native rim strokes/],
    [f=>{f.pixels[0].edges[0]=back;},/four actual native rim strokes/],
    [f=>{f.pixels[0].adjacent[3]=cyanRim;},/actual rim\/backing contrast/],
  ]){
    const f=fixture({width:320,variant:'primary',selected:'option2',reduced:true});
    f.s.rows[0].box=[28,483.59375,48,503.59375];
    f.s.rows[2].box=[28,539.59375,48,559.59375];f.s.rows[2].markBox=[33,544.59375,43,554.59375];
    mutate(f);
    assert.throws(()=>assertRaisedRadioPaint(f.s,f.pixels,f.settings,copy(f.s)),message);
  }
});

test('Raised failure-only readiness receipt preserves the original poll, native snapshot and timeout identity',async()=>{
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:true};
  const label='actual Raised native radio 320 option2';
  const success=fixture(settings).s;
  const initial=copy(success);initial.rows[2].focused=false;
  const later=copy(success);later.rows[2].focusVisible=false;
  const logs=[];let reads=0,settles=0,polls=0;
  const timeout=new Error('Timed out: '+label);
  const api={settle:async()=>{settles++;},read:async()=>[initial,later][reads++],
    poll:async(actual,probe)=>{polls++;assert.equal(actual,label);assert.equal(await probe(),null);assert.equal(await probe(),null);throw timeout;}};
  await assert.rejects(waitForRaisedNativeRadio(api,settings,line=>logs.push(line)),error=>error===timeout);
  assert.deepEqual([polls,settles,reads,logs.length],[1,2,2,1],'no extra read, wait or retry');
  const receipt=JSON.parse(logs[0].slice('FAILURE RECEIPT: original Raised native readiness '.length));
  assert.deepEqual(receipt.settings,{width:320,selected:'option2',reduced:true,forced:true});
  assert.deepEqual(receipt.last,later);
  assert.deepEqual(receipt.readiness,{same:true,focused:true,focusVisible:false,checked:true,inactive:true,width:true,reduced:true,forced:true,allRowsSameAndNotPending:true});

  const sequence=[initial,success];reads=settles=polls=0;logs.length=0;
  const pass=await waitForRaisedNativeRadio({settle:async()=>{settles++;},read:async()=>sequence[reads++],
    poll:async(actual,probe)=>{polls++;assert.equal(actual,label);assert.equal(await probe(),null);return probe();}},settings,line=>logs.push(line));
  assert.equal(pass,success,'return the original same observation, not a replacement');
  assert.deepEqual([polls,settles,reads,logs.length],[1,2,2,0]);
});

test('Raised readiness diagnostic rejects every original readiness defect, unrelated errors and logger faults',async()=>{
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:true};
  const timeout=new Error('Timed out: actual Raised native radio 320 option2');
  const mutations={
    same:s=>s.rows[2].same=false,focused:s=>s.rows[2].focused=false,focusVisible:s=>s.rows[2].focusVisible=false,
    checked:s=>s.rows[2].checked='false',inactive:s=>s.rows[2].active=true,
    width:s=>s.width=319,reduced:s=>s.reduced=false,forced:s=>s.forced=false,
    allRowsSameAndNotPending:s=>s.rows[1].pending=true,
  };
  for(const [name,mutate] of Object.entries(mutations)){
    const s=fixture(settings).s;mutate(s);const logs=[];let reads=0,settles=0,polls=0;
    await assert.rejects(waitForRaisedNativeRadio({settle:async()=>{settles++;},read:async()=>{reads++;return s;},
      poll:async(_label,probe)=>{polls++;assert.equal(await probe(),null);throw timeout;}},settings,line=>logs.push(line)),error=>error===timeout);
    assert.deepEqual([polls,settles,reads,logs.length],[1,1,1,1],name);
    const receipt=JSON.parse(logs[0].slice('FAILURE RECEIPT: original Raised native readiness '.length));
    assert.equal(receipt.readiness[name],false,name);assert.deepEqual(receipt.last,s);
  }
  for(const failure of [new Error('unrelated failure'),new Error('Timed out: actual Raised native radio 320 option2 (read failed)')]){
    const logs=[];let reads=0;
    await assert.rejects(waitForRaisedNativeRadio({settle:async()=>{},read:async()=>{reads++;return null;},
      poll:async(_label,probe)=>{assert.equal(await probe(),null);throw failure;}},settings,line=>logs.push(line)),error=>error===failure);
    assert.equal(reads,1);assert.equal(logs.length,0);
  }
  let reads=0;
  await assert.rejects(waitForRaisedNativeRadio({settle:async()=>{},read:async()=>{reads++;return null;},
    poll:async(_label,probe)=>{assert.equal(await probe(),null);throw timeout;}},settings,()=>{throw Error('logger fault');}),error=>error===timeout);
  assert.equal(reads,1,'even a logger fault cannot cause an extra read');
});

function transitionTarget(tag,id='',role=null,tab=-1){
  return {tagName:tag,id,tabIndex:tab,getAttribute:key=>key==='role'?role:null};
}
function transitionEvents(){
  const listeners=new Map();
  return {
    activeElement:null,listeners,
    addEventListener(type,fn,options){assert.equal(options.passive,true);assert.ok(!listeners.has(type));listeners.set(type,{fn,capture:!!options.capture});},
    removeEventListener(type,fn,capture=false){assert.equal(listeners.get(type)?.fn,fn);assert.equal(listeners.get(type)?.capture,!!capture);listeners.delete(type);},
    dispatch(type,details={}){listeners.get(type)?.fn({type,isTrusted:true,...details});}
  };
}
test('Raised passive transition observer records exact pointer, Tab, focus and media chronology with bounded cleanup',()=>{
  assert.equal(typeof raisedTransitions.observeRaisedFocusTransitions,'function','native transition observer missing');
  const doc=transitionEvents(),forced=transitionEvents(),reduced=transitionEvents();
  forced.matches=false;reduced.matches=true;
  const previous=transitionTarget('BUTTON','prior','button',0),selected=transitionTarget('BUTTON','r2-raised','radio',0),root=transitionTarget('DIV','raised-group','radiogroup',0);
  // Browser installs this exact self-contained function source in the existing CDP read.
  const browserObserver=Function('return ('+raisedTransitions.observeRaisedFocusTransitions.toString()+')')();
  const watch=browserObserver(doc,forced,reduced,6);
  assert.deepEqual([...doc.listeners.keys()],['pointerdown','pointerup','keydown','focusin','focusout']);
  assert.ok([...doc.listeners.values()].every(x=>x.capture));
  doc.activeElement=selected;
  doc.dispatch('pointerdown',{target:selected,button:0});
  doc.dispatch('pointerup',{target:selected,button:0});
  doc.dispatch('keydown',{target:selected,key:'ArrowDown'});
  doc.activeElement=previous;doc.dispatch('focusout',{target:selected,relatedTarget:previous});
  doc.dispatch('keydown',{target:previous,key:'Tab'});
  doc.activeElement=root;doc.dispatch('focusin',{target:root,relatedTarget:previous});
  doc.activeElement=selected;doc.dispatch('focusin',{target:selected,relatedTarget:root});
  forced.matches=true;forced.dispatch('change',{matches:true});
  const events=watch.snapshot(),summary=events.map(x=>[x.sequence,x.event,x.target?.id??null,x.related?.id??null,x.active?.id??null,x.key,x.trusted,x.forced,x.reduced]);
  assert.deepEqual(summary,[
    [2,'pointerup','r2-raised',null,'r2-raised',null,true,false,true],
    [3,'focusout','r2-raised','prior','prior',null,true,false,true],
    [4,'keydown','prior',null,'prior','Tab',true,false,true],
    [5,'focusin','raised-group','prior','raised-group',null,true,false,true],
    [6,'focusin','r2-raised','raised-group','r2-raised',null,true,false,true],
    [7,'media:forced',null,null,'r2-raised',null,true,true,true],
  ]);
  assert.equal(events[0].button,0);
  assert.deepEqual(events[4].active,{tag:'BUTTON',id:'r2-raised',role:'radio',tab:0});
  doc.activeElement=previous;reduced.matches=false;reduced.dispatch('change',{matches:false,isTrusted:false});
  assert.equal(events.at(-1).sequence,7,'prior returned chronology not live mutable array');
  assert.deepEqual(watch.snapshot().at(-1),{sequence:8,event:'media:reduced',key:null,button:null,trusted:false,target:null,related:null,active:{tag:'BUTTON',id:'prior',role:'button',tab:0},forced:true,reduced:false});
  watch.cleanup();
  assert.deepEqual([doc.listeners.size,forced.listeners.size,reduced.listeners.size],[0,0,0]);
  doc.dispatch('focusin',{target:selected});assert.equal(watch.snapshot().at(-1).sequence,8,'no leaked passive listeners');
});

test('Raised passive trace uses only the existing observation, original readiness and exact error identity',async()=>{
  assert.equal(typeof raisedTransitions.createRaisedReadinessTrace,'function','failure-only transition adapter missing');
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:true};
  const success=fixture(settings).s,failure=copy(success);failure.rows[2].focused=false;failure.rows[2].focusVisible=false;
  const initial=[{sequence:1,event:'focusin',active:{id:'r2-raised'}}],later=[...initial,{sequence:2,event:'media:forced',active:{id:'prior'}}];
  const logs=[];let reads=0,settles=0,polls=0;
  const originalTimeout=new Error('Timed out: actual Raised native radio 320 option2');
  const originalRead=async()=>[
    {...success,transitionTrace:initial},
    {...failure,transitionTrace:later},
  ][reads++];
  const trace=raisedTransitions.createRaisedReadinessTrace(originalRead,line=>logs.push(line));
  const before=await trace.read();
  assert.deepEqual(before,success);
  assert.deepEqual(Object.keys(before),Object.keys(success),'no diagnostic property reaches native equality or paint');
  assert.equal(before.rows,success.rows,'original native row object retained');
  assert.deepEqual(logs,[]);
  const api={read:trace.read,settle:async()=>{settles++;},poll:async(_label,probe)=>{polls++;assert.equal(await probe(),null);throw originalTimeout;}};
  await assert.rejects(waitForRaisedNativeRadio(api,settings,trace.emitFailure),e=>e===originalTimeout);
  assert.deepEqual([reads,settles,polls,logs.length],[2,1,1,2]);
  assert.deepEqual(JSON.parse(logs[0].slice('FAILURE RECEIPT: original Raised native readiness '.length)).last,failure);
  assert.deepEqual(JSON.parse(logs[1].slice('FAILURE RECEIPT: original Raised transition chronology '.length)),later);
  // Failed observer logging cannot replace the strict timeout or add a read.
  let adverseReads=0;
  const loggerFault=raisedTransitions.createRaisedReadinessTrace(async()=>{adverseReads++;return {...failure,transitionTrace:later};},line=>{if(line.includes('chronology'))throw Error('trace logger fault');});
  await assert.rejects(waitForRaisedNativeRadio({...api,read:loggerFault.read},settings,loggerFault.emitFailure),e=>e===originalTimeout);
  assert.equal(adverseReads,1);
  // Success and unrelated failures never emit transition receipts.
  logs.length=0;reads=0;const passing=raisedTransitions.createRaisedReadinessTrace(async()=>{reads++;return {...success,transitionTrace:later};},line=>logs.push(line));
  const accepted=await waitForRaisedNativeRadio({read:passing.read,settle:async()=>{},poll:async(_label,probe)=>probe()},settings,passing.emitFailure);
  assert.deepEqual(accepted,success);assert.deepEqual([reads,logs.length],[1,0]);
  const unrelated=new Error('unrelated failed read');
  await assert.rejects(waitForRaisedNativeRadio({read:passing.read,settle:async()=>{},poll:async(_label,probe)=>{await probe();throw unrelated;}},settings,passing.emitFailure),e=>e===unrelated);
  assert.equal(logs.length,0);
});

test('Raised original post-press group-only entry completes exactly one genuine forward Tab before media',async()=>{
  const complete=raisedTransitions.completeRaisedPressEntry;
  assert.equal(typeof complete,'function','native post-press entry correction missing');
  // Actual ordinary PR 53240814914/job 164875404093 passive chronology:
  // selected radio retained pointer focus, first trusted Tab entered the
  // native radiogroup root, then forced media changed while root stayed active.
  const chronology=[{"sequence":26,"event":"pointerdown","key":null,"target":{"tag":"circle","id":null,"role":null,"tab":-1},"active":{"tag":"BUTTON","id":"r2-raised","role":"radio","tab":0},"forced":false,"reduced":true,"trusted":true},{"sequence":27,"event":"pointerup","key":null,"target":{"tag":"circle","id":null,"role":null,"tab":-1},"active":{"tag":"BUTTON","id":"r2-raised","role":"radio","tab":0},"forced":false,"reduced":true,"trusted":true},{"sequence":28,"event":"focusout","key":null,"target":{"tag":"BUTTON","id":"r2-raised","role":"radio","tab":0},"active":{"tag":"BODY","id":null,"role":null,"tab":-1},"forced":false,"reduced":true,"trusted":true},{"sequence":29,"event":"focusin","key":null,"target":{"tag":"BUTTON","id":"r1-pill","role":"radio","tab":0},"active":{"tag":"BUTTON","id":"r1-pill","role":"radio","tab":0},"forced":false,"reduced":true,"trusted":true},{"sequence":30,"event":"keydown","key":"Tab","target":{"tag":"BUTTON","id":"r1-pill","role":"radio","tab":0},"active":{"tag":"BUTTON","id":"r1-pill","role":"radio","tab":0},"forced":false,"reduced":true,"trusted":true},{"sequence":31,"event":"focusout","key":null,"target":{"tag":"BUTTON","id":"r1-pill","role":"radio","tab":0},"active":{"tag":"BODY","id":null,"role":null,"tab":-1},"forced":false,"reduced":true,"trusted":true},{"sequence":32,"event":"focusin","key":null,"target":{"tag":"DIV","id":null,"role":"radiogroup","tab":0},"active":{"tag":"DIV","id":null,"role":"radiogroup","tab":0},"forced":false,"reduced":true,"trusted":true},{"sequence":33,"event":"media:forced","key":null,"target":null,"active":{"tag":"DIV","id":null,"role":"radiogroup","tab":0},"forced":true,"reduced":true,"trusted":true}];
  assert.deepEqual(chronology.slice(-2).map(e=>[e.event,e.active.role,e.forced]),[['focusin','radiogroup',false],['media:forced','radiogroup',true]]);
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:false};
  const {s}=fixture(settings),native=copy(s);
  native.rows[2].focused=false;native.rows[2].focusVisible=false;
  native.keys=[['keydown','ArrowDown','r1-raised',true],['keydown',' ','r2-raised',true],['click',null,'r2-raised',true]];
  const entry={same:true,groupFocused:true,groupTab:0,groupId:''};
  const settled=copy(s);settled.keys=[...native.keys,['keydown','Tab','',true]];
  const calls=[];
  const result=await complete({readEntry:async()=>{calls.push('read');return {native,entry};},
    tab:async()=>{calls.push('Tab');},wait:async actual=>{calls.push('wait');assert.deepEqual(actual,settings);return settled;}},settings);
  assert.deepEqual(calls,['read','Tab','wait']);
  assert.deepEqual(result,{additionalTab:true,selected:'option2',focused:true,focusVisible:true,tab:0,form:[['raised-choice','option2']]});
  // Preserve the original post-media readiness and actual selected focus
  // oracle: a later forced-media focus loss must still timeout, not recover.
  const forced={...settings,forced:true},lost=fixture(forced).s;lost.rows[2].focused=false;lost.rows[2].focusVisible=false;
  const timeout=new Error('Timed out: actual Raised native radio 320 option2');
  await assert.rejects(waitForRaisedNativeRadio({read:async()=>lost,settle:async()=>{},poll:async(_label,probe)=>{assert.equal(await probe(),null);throw timeout;}},forced,()=>{}),e=>e===timeout);
});
test('Raised native press entry never tabs again from selected, outside, wrong group, wrong role, state or form',async()=>{
  const complete=raisedTransitions.completeRaisedPressEntry??(async()=>{throw Error('missing entry correction');});
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:false};
  const {s}=fixture(settings),entry={same:true,groupFocused:false,groupTab:0,groupId:''};let tabs=0,waits=0;
  const result=await complete({readEntry:async()=>({native:s,entry}),tab:async()=>{tabs++;},wait:async()=>{waits++;return s;}},settings);
  assert.equal(result.additionalTab,false);assert.deepEqual([tabs,waits],[0,1]);
  const timeout=new Error('Timed out: actual Raised native radio 320 option2');
  const mutations=[
    (_,e)=>e.groupFocused=false,(_,e)=>e.same=false,(_,e)=>e.groupTab=-1,(_,e)=>e.groupId=null,
    (n)=>n.rows[2].same=false,(n)=>n.rows[2].role='button',(n)=>n.rows[2].proxy=false,(n)=>n.rows[2].tab=-1,
    (n)=>n.rows[0].tab=0,(n)=>n.rows[2].checked='false',(n)=>n.rows[2].disabled=true,(n)=>n.rows[2].active=true,
    (n)=>n.rows[2].pending=true,(n)=>n.form=[['raised-choice','option1']],(n)=>n.valid=false,
    (n)=>n.forced=true,(n)=>n.rows[0].focusVisible=true,(n)=>n.group='group',(n)=>delete n.rows[2].pending,
  ];
  for(const [i,mutate] of mutations.entries()){
    const native=copy(s),e={...entry,groupFocused:true};native.rows[2].focused=false;native.rows[2].focusVisible=false;mutate(native,e);
    let calls=0,reads=0;
    await assert.rejects(complete({readEntry:async()=>{reads++;return {native,entry:e};},tab:async()=>{assert.fail('unexpected Tab '+i);},
      wait:async()=>{calls++;throw timeout;}},settings),failure=>failure===timeout);
    assert.deepEqual([reads,calls],[1,1]);
  }
});
test('Raised actual group-only completion rejects untrusted, missing or duplicate Tab and wrong selected state without retry',async()=>{
  const complete=raisedTransitions.completeRaisedPressEntry??(async()=>{throw Error('missing entry correction');});
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:false};
  const s=fixture(settings).s,entry={same:true,groupFocused:true,groupTab:0,groupId:''},native=copy(s);
  native.rows[2].focused=false;native.rows[2].focusVisible=false;
  for(const mutate of [
    n=>n.keys=[], n=>n.keys=[['keydown','Tab','',false]], n=>n.keys=[['keydown','Tab','r2-raised',true]],
    n=>n.keys=[['keydown','Tab','',true],['keydown','Tab','',true]], n=>n.form=[['raised-choice','option1']], n=>n.rows[2].focusVisible=false,
  ]){
    const after=copy(s);after.keys=[['keydown','Tab','',true]];mutate(after);
    let tabs=0,waits=0,reads=0;
    await assert.rejects(complete({readEntry:async()=>{reads++;return {native,entry};},tab:async()=>{tabs++;},wait:async()=>{waits++;return after;}},settings));
    assert.deepEqual([reads,tabs,waits],[1,1,1]);
  }
  const original=new Error('Timed out: actual Raised native radio 320 option2');let tabs=0;
  await assert.rejects(complete({readEntry:async()=>({native,entry}),tab:async()=>{tabs++;},wait:async()=>{throw original;}},settings),e=>e===original);
  assert.equal(tabs,1);
});
test('Raised entry boundary rides the existing native observation and is stripped from physical equality',async()=>{
  const settings={width:320,selected:'option2',variant:'primary',reduced:true,forced:false},s=fixture(settings).s;
  const entry={same:true,groupFocused:true,groupTab:0,groupId:''};let reads=0;
  const traced=raisedTransitions.createRaisedReadinessTrace(async()=>{reads++;return {...s,entryBoundary:entry,transitionTrace:[]};});
  assert.equal(typeof traced.readEntry,'function');
  const observed=await traced.readEntry();
  assert.deepEqual(observed,{native:s,entry});assert.equal(reads,1);assert.equal(observed.native.rows,s.rows);
  assert.deepEqual(await traced.read(),s);assert.equal(reads,2);assert.ok(!Object.hasOwn(observed.native,'entryBoundary'));
});
