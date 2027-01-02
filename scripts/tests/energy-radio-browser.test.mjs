import assert from 'node:assert/strict';
import test from 'node:test';
import { assertEnergyNativeRadio, assertEnergyForcedRadioPaint, energyRadioProbes } from '../energy-radio-browser.mjs';
import * as energyRadio from '../energy-radio-browser.mjs';

const canvas=[255,255,255,255],ink=[0,0,0,255],highlight=[5,0,72,204],focus=[55,51,109,255],blue=[0,170,255,255],clear=[0,0,0,0];
const expected=(width=320,selected='option1',forced=true)=>({width,selected,forced,reduced:width===320});
function fixture(settings=expected(),fractional=false){
  const {width,selected,forced,reduced}=settings;
  const rows=['option1','locked','option2'].map((value,i)=>{
    const checked=value===selected,disabled=i===1,l=30+(fractional?.5:0),t=200+i*28+(fractional?.375:0),box=[l,t,l+16,t+16];
    return {id:['r1-energy-shield','locked-energy-shield','r2-energy-shield'][i],tag:'BUTTON',type:'button',role:'radio',value,checked:String(checked),
      state:checked?'checked':'unchecked',disabled,ref:'BUTTON',linked:true,form:true,group:true,proxy:true,same:true,pending:false,
      tab:checked?0:-1,focus:checked,focusVisible:checked,hit:true,box,markTag:checked?'DIV':null,
      markBox:checked?[l+3,t+3,l+13,t+13]:null,markInk:checked?(forced?ink:blue):null,markAdjust:checked?(forced?'none':'auto'):null,
      border:Array(4).fill('1px'),radius:Array(4).fill('0px'),clip:'none',edges:Array(4).fill(forced?ink:blue),text:forced?ink:blue,background:clear,
      outline:checked&&forced?['solid','2px','2px']:['none','0px','0px'],focusInk:checked&&forced?highlight:blue,adjust:'auto',
      shadow:checked&&!forced?'0px 0px 0px 2px rgb(30, 41, 59), 0px 0px 0px 4px rgb(0, 170, 255)':'none',ringInk:checked?blue:null,ringOffset:checked?'2px':'0px'};
  });
  return {same:true,focused:true,width,height:900,dpr:1,client:width-15,page:width-15,forced,reduced,effects:false,
    group:'radiogroup',orientation:'vertical',required:'true',label:'energy-shield preview choices',form:[['energy-choice',selected]],
    valid:true,system:[canvas,ink,highlight,canvas],rows,keys:[]};
}
function proof(settings=expected(),fractional=false){
  const before=fixture(settings,fractional),requests=[before.rows[0],before.rows[2]].map(energyRadioProbes);
  const pixels=[before.rows[0],before.rows[2]].map((row,i)=>{
    const selected=row.value===settings.selected;
    return {rim:Array(4).fill(ink),outer:Array.from({length:24},(_,n)=>selected&&(n%6===2||n%6===3)?focus:canvas),
      face:Array(4).fill(canvas),mark:Array(requests[i].mark.length).fill(selected?ink:canvas)};
  });
  return {settings,before,after:structuredClone(before),requests,pixels:structuredClone(pixels)};
}
test('actual native Energy radio receipt preserves ordinary plasma geometry and exact independent forced ink/focus at each width',()=>{
  for(const width of [1440,320])for(const selected of ['option1','option2']){
    const ordinary=expected(width,selected,false);assertEnergyNativeRadio(fixture(ordinary),ordinary);
    for(const fractional of [false,true]){
      const p=proof(expected(width,selected),fractional),r=assertEnergyForcedRadioPaint(p),chosen=r.find(row=>row.value===selected);
      assert.equal(chosen.rim,21);assert.equal(chosen.mark,21);assert.ok(chosen.focus>11);assert.equal(chosen.markPixels,fractional?81:100);
    }
  }
});
test('Energy native state rejects stale hosts, missing required proxy/label, invalid focus, and changed exact ordinary or forced roles',()=>{
  const mutations=[
    s=>{s.same=false;},s=>{s.rows[0].ref='SPAN';},s=>{s.rows[0].type='submit';},s=>{s.rows[0].proxy=false;},s=>{s.rows[0].linked=false;},
    s=>{s.rows[0].tab=-1;},s=>{s.rows[1].disabled=false;},s=>{s.rows[0].box[2]++;},s=>{s.rows[0].radius[0]='2px';},
    s=>{s.rows[0].markBox=null;},s=>{s.rows[2].markTag='DIV';},s=>{s.rows[0].markAdjust='auto';},s=>{s.rows[0].focusInk=ink;},
    s=>{s.rows[0].outline[2]='0px';},s=>{s.rows[0].focusVisible=false;},s=>{s.rows[0].shadow='0 0 2px white';},
    s=>{s.form=[['energy-choice','locked']];},s=>{s.effects=true;},s=>{s.rows[0].edges[3]=highlight;},
  ];
  for(const mutate of mutations){const s=fixture();mutate(s);assert.throws(()=>assertEnergyNativeRadio(s,expected()),{code:'ERR_ASSERTION'});}
  const ordinary=fixture(expected(320,'option1',false));ordinary.rows[0].ringInk=ink;assert.throws(()=>assertEnergyNativeRadio(ordinary,expected(320,'option1',false)),/original ordinary/);
});
test('Energy original physical samples reject missing or shifted contour, partial mark, false unchecked mark, spill, or drift',()=>{
  for(const mutate of [
    p=>{p.after.rows[0].box[0]++;},p=>{p.requests[0].mark[0][0]++;},
    p=>{p.pixels[0].rim[0]=canvas;},p=>{p.pixels[0].outer[2]=canvas;},p=>{p.pixels[0].outer[1]=focus;},
    p=>{p.pixels[0].outer[4]=ink;},p=>{p.pixels[0].mark[0]=canvas;},p=>{p.pixels[0].mark.pop();},
    p=>{p.pixels[0].face[0]=ink;},p=>{p.pixels[1].mark[0]=ink;},p=>{p.pixels[1].outer[2]=focus;},
  ]){const p=proof();mutate(p);assert.throws(()=>assertEnergyForcedRadioPaint(p),{code:'ERR_ASSERTION'});}
  const weak=proof(),faint=[240,240,240,255];
  for(const s of [weak.before,weak.after]){s.system[1]=faint;for(const r of s.rows)if(!r.disabled){r.edges=Array(4).fill(faint);r.text=faint;if(r.markInk)r.markInk=faint;}}
  for(const p of weak.pixels)p.rim=Array(4).fill(faint);weak.pixels[0].mark=Array(weak.pixels[0].mark.length).fill(faint);
  assert.throws(()=>assertEnergyForcedRadioPaint(weak),/actual four native/);
});

test('Energy native cleanup attempts all restorations and cannot replace the primary strict error',async()=>{
  assert.equal(typeof energyRadio.restoreEnergyRadioObservation,'function','primary-preserving cleanup contract');
  const restoreEnergyRadioObservation=energyRadio.restoreEnergyRadioObservation;
  const primary=new Error('original native physical assertion'),cleanup=new Error('native stop failure'),calls=[];
  const actions=()=>({stop:async()=>{calls.push('stop');throw cleanup;},media:async()=>{calls.push('media');throw Error('media restoration failure');},viewport:async()=>{calls.push('viewport');}});
  async function observe(fail){let failed=false;try{if(fail)throw primary;}catch(error){failed=true;throw error;}
    finally{await restoreEnergyRadioObservation(actions(),failed,()=>{throw Error('logger failed');});}}
  await assert.rejects(observe(true),error=>error===primary);assert.deepEqual(calls.splice(0),['stop','media','viewport']);
  await assert.rejects(observe(false),error=>error===cleanup);assert.deepEqual(calls.splice(0),['stop','media','viewport']);
});

const entryFailureMessage='actual preceding Energy tab stop unavailable';
function entryFixture({success=false,unavailable=false,focusThrows=false,styleThrows=false}={}){
  const calls=[],diagnosticReads=[],css={display:'block',visibility:'visible',position:'static',overflow:'visible',overflowX:'visible',overflowY:'visible',pointerEvents:'auto',transform:'none'};
  const make=(tag,id,position=2,props={})=>{
    const attributes={...props.attrs};const n={tagName:tag,id,tabIndex:props.tab??0,isConnected:true,hidden:props.hidden??false,inert:props.inert??false,
      disabled:props.disabled,type:props.type,parentElement:props.parent??null,position,inGroup:props.inGroup??false,
      getAttribute:key=>attributes[key]??null,matches:q=>q===':disabled'&&!!props.disabled,
      getClientRects:()=>props.visible===false?[]:[{}],getBoundingClientRect:()=>{diagnosticReads.push(id);return {left:0,top:1,right:10,bottom:11};}};
    return n;
  };
  const body=make('BODY','body',10,{tab:-1}),wrap=make('DIV','wrap',2,{parent:body,inert:true,attrs:{inert:''},tab:-1});
  const group=make('DIV','energy-group',0,{attrs:{role:'radiogroup'},parent:body,tab:-1});
  group.compareDocumentPosition=node=>node.position;group.contains=node=>node.inGroup;
  const items=Array.from({length:13},(_,i)=>make('BUTTON','prior-'+i,2,{parent:body,type:'button'}));
  const candidate=make('INPUT','real-preceding',2,{type:'radio',parent:wrap,attrs:{tabindex:'0','aria-hidden':'true'}});
  const excluded=make('INPUT','negative',2,{type:'hidden',parent:body,tab:-1}),inside=make('BUTTON','inside',2,{parent:group,type:'button',inGroup:true}),following=make('BUTTON','after',4,{parent:body,type:'button'});
  const list=unavailable?[excluded,inside,following]:[...items,candidate,excluded,inside,following];
  const doc={body,activeElement:body,querySelector:s=>{calls.push(['group',s]);return group;},
    querySelectorAll:s=>{calls.push(['query',s]);return list;},hasFocus:()=>true,defaultView:{innerWidth:1440,innerHeight:900}};
  candidate.focus=options=>{calls.push(['focus',options]);if(focusThrows)throw focusThrows;if(success)doc.activeElement=candidate;};
  const observer={group,form:{contains:n=>n===group},setEntry:node=>calls.push(['entry',node])};
  const style=node=>{if(styleThrows)throw Error('diagnostic CSS read failure');return css;};
  return {doc,observer,style,calls,diagnosticReads,candidate,body};
}
test('Energy preceding entry failure records the original selected candidate and actual active identity only after the one unchanged failed focus',()=>{
  assert.equal(typeof energyRadio.attemptEnergyRadioEntry,'function');
  const x=entryFixture();
  assert.throws(()=>energyRadio.attemptEnergyRadioEntry('form',x.doc,x.observer,2,x.style),error=>error.message===entryFailureMessage);
  assert.deepEqual(x.calls.map(c=>c[0]),['group','query','entry','focus']);
  assert.equal(x.calls[2][1],x.candidate);assert.deepEqual(x.calls[3][1],{preventScroll:true});
  const r=x.observer.entryFailure;assert.equal(r.available,true);assert.equal(r.heldGroup,true);assert.equal(r.heldForm,true);
  assert.deepEqual([r.selected.native.tag,r.selected.native.id,r.selected.native.nativeType,r.selected.native.rawTabIndex,r.selected.native.tabIndex,r.selected.native.ariaHidden],
    ['INPUT','real-preceding','radio','0',0,'true']);
  assert.equal(r.selected.ancestors.rows[0].inert,true);assert.equal(r.selected.ancestors.rows[0].inertAttribute,'');
  assert.equal(r.selected.native.connected,true);assert.equal(r.selected.native.disabled,null);
  assert.equal(r.active.native.id,'body');assert.equal(r.activeIsBody,true);assert.equal(r.active.queryIndex,-1);
  assert.equal(r.queryCount,17);assert.equal(r.eligibleCount,14);assert.equal(r.selectedIndex,13);
  assert.equal(r.eligibleTail.length,8);assert.equal(r.eligibleTail.at(-1).native.id,'real-preceding');
  assert.equal(r.adjacent.filter(n=>n.selected).length,1);assert.ok(r.adjacent.length<=9);
  assert.equal(r.adjacent.find(n=>n.native.id==='negative').eligibleIndex,-1);
  assert.equal(r.adjacent.find(n=>n.native.id==='inside').eligibleIndex,-1);
  assert.equal(r.adjacent.find(n=>n.native.id==='after').eligibleIndex,-1);
  const deep=entryFixture();let p=deep.candidate.parentElement;for(let i=0;i<15;i++)p={...p,id:'ancestor-'+i,parentElement:p};deep.candidate.parentElement=p;
  assert.throws(()=>energyRadio.attemptEnergyRadioEntry('form',deep.doc,deep.observer,2,deep.style),error=>error.message===entryFailureMessage);
  assert.equal(deep.observer.entryFailure.selected.ancestors.rows.length,12);assert.equal(deep.observer.entryFailure.selected.ancestors.truncated,true);
  assert.deepEqual(deep.calls.map(c=>c[0]),['group','query','entry','focus']);
});
test('Energy entry success, missing predecessor, and actual focus exceptions never run the failure-only passive diagnostic',()=>{
  const good=entryFixture({success:true});energyRadio.attemptEnergyRadioEntry('form',good.doc,good.observer,2,good.style);
  assert.deepEqual(good.calls.map(c=>c[0]),['group','query','entry','focus']);assert.equal(good.doc.activeElement,good.candidate);
  assert.equal(good.observer.entryFailure,undefined);assert.deepEqual(good.diagnosticReads,[]);
  const missing=entryFixture({unavailable:true});
  assert.throws(()=>energyRadio.attemptEnergyRadioEntry('form',missing.doc,missing.observer,2,missing.style),/missing preceding native Energy radio tab stop/);
  assert.deepEqual(missing.calls.map(c=>c[0]),['group','query']);assert.equal(missing.observer.entryFailure,undefined);
  const original=new Error('native focus method error'),thrown=entryFixture({focusThrows:original});
  assert.throws(()=>energyRadio.attemptEnergyRadioEntry('form',thrown.doc,thrown.observer,2,thrown.style),error=>error===original);
  assert.deepEqual(thrown.calls.map(c=>c[0]),['group','query','entry','focus']);assert.equal(thrown.observer.entryFailure,undefined);
  const fault=entryFixture({styleThrows:true});
  assert.throws(()=>energyRadio.attemptEnergyRadioEntry('form',fault.doc,fault.observer,2,fault.style),error=>error.message===entryFailureMessage);
  assert.deepEqual(fault.observer.entryFailure,{available:false,reason:'passive preceding identity read failed'});
  assert.deepEqual(fault.calls.map(c=>c[0]),['group','query','entry','focus']);
});
test('Energy preceding entry diagnostic reports only the original targeted error and cannot replace it even if read or logger fails',async()=>{
  assert.equal(typeof energyRadio.reportEnergyRadioEntryFailure,'function');
  const original=new Error(entryFailureMessage),other=new Error('other native failure'),events=[];
  const attempt=error=>async()=>{if(error)throw error;return 'normal';},read=async()=>{events.push('read');return {available:true,selected:{id:'original'}};};
  const emit=line=>events.push(line),report=energyRadio.reportEnergyRadioEntryFailure;
  assert.equal(await report(attempt(null),read,emit),'normal');assert.deepEqual(events,[]);
  await assert.rejects(report(attempt(other),read,emit),error=>error===other);assert.deepEqual(events,[]);
  await assert.rejects(report(attempt(original),read,emit),error=>error===original);
  assert.equal(events.shift(),'read');assert.deepEqual(JSON.parse(events.shift().slice('Energy Radio original preceding focus failure '.length)),{available:true,selected:{id:'original'}});
  await assert.rejects(report(attempt(original),async()=>{throw Error('read failure');},emit),error=>error===original);
  await assert.rejects(report(attempt(original),read,()=>{throw Error('logger failure');}),error=>error===original);
  const exotic={toString(){throw Error('format failure');}};
  await assert.rejects(report(attempt(exotic),read,emit),error=>error===exotic);
});

function redirectedEntryFixture(){
  const calls=[],diagnosticReads=[],css={display:'block',visibility:'visible',position:'static',overflow:'visible',overflowX:'visible',overflowY:'visible',pointerEvents:'auto',transform:'none'};
  const make=(tag,id,position,attributes={},properties={})=>{
    const n={tagName:tag,id,position,attributes,tabIndex:-1,isConnected:true,hidden:false,inert:false,parentElement:null,...properties,
      getAttribute:key=>n.attributes[key]??null,matches:query=>query===':disabled'&&n.disabled===true,
      getClientRects:()=>n.isConnected?[{}]:[],getBoundingClientRect:()=>{diagnosticReads.push(id);return {left:0,top:1,right:10,bottom:11};},
      closest:()=>null,contains:()=>false,compareDocumentPosition:other=>other.position};
    return n;
  };
  const body=make('BODY','body',10);
  const defaultTile=make('DIV','default-tile',2,{'data-showcase-family':'default'}),energyTile=make('DIV','energy-tile',0,{'data-showcase-family':'energy-shield'});
  defaultTile.nextElementSibling=energyTile;
  const preceding=make('DIV','',2,{role:'radiogroup','aria-label':'default preview choices',tabindex:'0'},{tabIndex:0,parentElement:defaultTile});
  const selected=make('BUTTON','r1-default',2,{role:'radio','aria-checked':'true','data-state':'checked',tabindex:'-1'},{type:'button',disabled:false,parentElement:preceding});
  const second=make('BUTTON','r2-default',2,{role:'radio','aria-checked':'false','data-state':'unchecked',tabindex:'-1'},{type:'button',disabled:false,parentElement:preceding});
  const form=make('FORM','energy-form',0,{'data-energy-radio-form':''},{parentElement:energyTile});
  const group=make('DIV','',0,{role:'radiogroup','aria-label':'energy-shield preview choices',tabindex:'0'},{tabIndex:0,parentElement:form});
  const energyFirst=make('BUTTON','r1-energy-shield',20,{role:'radio','aria-checked':'true','data-state':'checked',tabindex:'-1'},{type:'button',disabled:false,parentElement:group});
  preceding.contains=n=>n===selected||n===second;group.contains=n=>n===energyFirst||n===group;
  form.contains=n=>n===group||n===energyFirst;
  preceding.closest=q=>q==='[data-showcase-family="default"]'?defaultTile:null;
  group.closest=q=>q==='[data-showcase-family="energy-shield"]'?energyTile:null;
  selected.closest=q=>q==='[role=radiogroup]'?preceding:null;second.closest=q=>q==='[role=radiogroup]'?preceding:null;
  const list=[preceding,selected,second,group,energyFirst],ids=new Map([[selected.id,selected],[second.id,second],[energyFirst.id,energyFirst]]);
  const doc={body,activeElement:body,querySelector:selector=>selector==='form [role=radiogroup]'?group:selector==='form'?form:null,
    querySelectorAll:()=>list,getElementById:id=>ids.get(id)??null,hasFocus:()=>true,defaultView:{innerWidth:1440,innerHeight:900}};
  preceding.focus=options=>{calls.push(['focus',preceding,options]);doc.activeElement=selected;};
  const observer={group,form,nodes:[energyFirst],setEntry:node=>calls.push(['entry',node])};
  return {doc,observer,style:()=>css,calls,diagnosticReads,preceding,selected,second,group,energyFirst,defaultTile,energyTile,list,ids};
}
test('Energy actual-shaped original Default Radix group focus redirects to the checked native first radiobutton and only rebinds the held entry',()=>{
  const x=redirectedEntryFixture();
  energyRadio.attemptEnergyRadioEntry('form',x.doc,x.observer,2,x.style);
  assert.deepEqual(x.calls,[['entry',x.preceding],['focus',x.preceding,{preventScroll:true}],['entry',x.selected]]);
  assert.equal(x.doc.activeElement,x.selected);assert.equal(x.selected.tabIndex,-1,'actual immediate pre-React-update tabindex');
  assert.equal(x.observer.entryFailure,undefined);assert.deepEqual(x.diagnosticReads,[]);
});
test('Energy Default redirect fails closed for any unrelated, stale, nonselected, disabled, hidden, wrong native group or nonadjacent target',()=>{
  const cases=[
    x=>{x.selected.attributes['aria-checked']='false';},
    x=>{x.selected.attributes['data-state']='unchecked';},
    x=>{x.selected.id='r2-default';},
    x=>{x.ids.set('r1-default',x.second);},
    x=>{x.selected.tagName='DIV';},
    x=>{x.selected.type='submit';},
    x=>{x.selected.attributes.role='button';},
    x=>{x.selected.disabled=true;},
    x=>{x.selected.attributes['aria-disabled']='true';},
    x=>{x.selected.isConnected=false;},
    x=>{x.preceding.focus=options=>{x.calls.push(['focus',x.preceding,options]);x.selected.tabIndex=3;x.doc.activeElement=x.selected;};},
    x=>{x.selected.closest=()=>null;},
    x=>{x.preceding.contains=()=>false;},
    x=>{x.selected.closest=q=>q==='[role=radiogroup]'?x.preceding:q==='[inert], [hidden], [aria-hidden="true"]'?x.defaultTile:null;},
    x=>{x.preceding.attributes['aria-label']='other preview choices';},
    x=>{x.defaultTile.nextElementSibling=null;},
    x=>{x.list.splice(2,0,x.energyFirst);},
    x=>{x.group.attributes['aria-label']='wrong destination';},
    x=>{x.observer.group=x.preceding;},
    x=>{x.observer.nodes=[];},
    x=>{x.second.attributes['aria-checked']='true';},
    x=>{x.preceding.focus=options=>{x.calls.push(['focus',x.preceding,options]);x.doc.activeElement=x.second;};},
  ];
  for(const mutate of cases){
    const x=redirectedEntryFixture();mutate(x);
    assert.throws(()=>energyRadio.attemptEnergyRadioEntry('form',x.doc,x.observer,2,x.style),error=>error.message===entryFailureMessage);
    assert.deepEqual(x.calls.map(x=>x[0]),['entry','focus']);
    assert.ok(x.observer.entryFailure,'original passive failure-only diagnostic retained after mismatch');
  }
});
