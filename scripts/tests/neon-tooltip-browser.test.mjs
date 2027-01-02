import assert from 'node:assert/strict';
import test from 'node:test';
import {assertNeonTooltipPaint, assertNeonTooltipPaintWithReceipt, assertNeonTooltipAmbientPlacement} from '../neon-tooltip-browser.mjs';
import * as neonBrowser from '../neon-tooltip-browser.mjs';

function fixture(options={}){
  const expected={width:1440,variant:'default',effects:false,reduced:false,forced:false,entry:false,...options};
  const {width,variant,effects,reduced,forced,entry}=expected,black=[0,0,0,255],white=[255,255,255,255];
  const primary=variant==='primary',accent=primary?[6,182,212,255]:[100,116,139,255];
  const background=primary?accent:[30,41,59,255],paired=primary?black:[226,232,240,255],ring=primary?[8,145,178,255]:[148,163,184,255];
  const system=[white,black,black],fill=forced?white:background,ink=forced?black:paired,edge=forced?black:ring,quiet=forced?white:[10,14,20,255];
  const state={open:true,triggerTag:'BUTTON',contentTag:'DIV',ref:'DIV',sameTrigger:true,sameContent:true,focus:true,focusVisible:true,linked:true,role:'tooltip',label:'Tooltip content',hit:true,state:'instant-open',side:'top',width,height:900,page:width,dpr:1,
    box:[80,190,240,222],triggerBox:[118,226,194,252],glyph:[94,199,226,213],scroll:[0,100],forced,reduced,effects,pending:false,opacity:'1',transition:entry?'opacity':'all',duration:entry?'0.15s':'0s',
    border:Array(4).fill('2px'),radius:Array(4).fill('0px'),shadow:effects&&!forced?'rgb(6, 182, 212) 0px 0px 10px 0px':'none',textShadow:'none',textStroke:'0px',textTransform:'uppercase',adjust:'auto',accent,background,paired,ring,system,fill,ink,edge,
    motion:entry?[['transitionrun','opacity',true,0],['transitionstart','opacity',true,0],['transitionend','opacity',true,.15]]:[],keys:[['Tab',true]]};
  const pixels={edges:Array.from({length:8},()=>[...edge]),quiet:[[...quiet],[...quiet]],rows:Array.from({length:4},()=>({left:[...fill],right:[...fill],pixels:[...Array.from({length:8},()=>[...fill]),[...ink],[...ink]]}))};
  return {state,pixels,expected,after:structuredClone(state)};
}
const verify=c=>assertNeonTooltipPaint(c.state,c.pixels,c.expected,c.after);
function state(c,key,value){c.state[key]=value;c.after[key]=structuredClone(value);}

test('Neon native Tooltip oracle admits stock qualified tube and glyph receipts in all media',()=>{
  for(const settings of [{},{variant:'primary',effects:true,entry:true},{width:320,variant:'primary',effects:true,reduced:true},{width:320,variant:'primary',effects:true,reduced:true,forced:true}]){
    const c=fixture(settings),r=verify(c);assert.ok(r.edge>=3&&r.pair>=4.5&&r.glyph>=4.5&&r.legible>=5);
  }
});
test('Neon native Tooltip oracle rejects nonnative host, missing trusted Tab, changed screenshot state and physical defects',()=>{
  const mutate=[
    c=>state(c,'triggerTag','SPAN'),c=>state(c,'contentTag','SPAN'),c=>state(c,'ref','SPAN'),c=>state(c,'sameContent',false),c=>state(c,'sameTrigger',false),c=>state(c,'focusVisible',false),c=>state(c,'linked',false),c=>state(c,'role','alert'),
    c=>state(c,'keys',[['Tab',false]]),c=>state(c,'state','closed'),c=>state(c,'pending',true),c=>state(c,'opacity','.5'),c=>{c.after.box[0]++},c=>state(c,'page',1441),c=>state(c,'triggerBox',[118,180,194,210]),c=>state(c,'border',['1px','2px','2px','2px']),c=>state(c,'radius',['2px','0px','0px','0px']),c=>state(c,'shadow','rgb(6, 182, 212) 0px 0px 10px 0px'),
    c=>{c.pixels.edges.pop()},...Array.from({length:8},(_,i)=>c=>{c.pixels.edges[i]=[0,0,0,255]}),c=>{c.pixels.quiet[0]=[...c.state.edge]},c=>{c.pixels.rows[0].left=[0,0,0,255]},
    c=>{c.pixels.rows[0].pixels[1]=[255,0,255,255]},c=>{c.pixels.rows.forEach(row=>row.pixels=row.pixels.map(()=>[...c.state.fill]))}
  ];
  for(const apply of mutate){const c=fixture();apply(c);assert.throws(()=>verify(c),{code:'ERR_ASSERTION'},String(apply));}
});
test('Neon stock entry proof rejects extra/replayed motion, untrusted timing and false forced roles',()=>{
  const expected={variant:'primary',effects:true,entry:true};
  for(const apply of [c=>state(c,'motion',[]),c=>state(c,'motion',[...c.state.motion,['transitionrun','opacity',true,0]]),c=>state(c,'motion',[['transitionrun','opacity',false,0],...c.state.motion.slice(1)]),c=>state(c,'duration','0.3s'),c=>state(c,'transition','all')]){
    const c=fixture(expected);apply(c);assert.throws(()=>verify(c),{code:'ERR_ASSERTION'});
  }
  for(const apply of [c=>state(c,'motion',[['transitionstart','opacity',true,0]]),c=>state(c,'duration','0.15s'),c=>state(c,'edge',[8,145,178,255]),c=>state(c,'adjust','none')]){
    const c=fixture({width:320,variant:'primary',effects:true,reduced:true,forced:true});apply(c);assert.throws(()=>verify(c),{code:'ERR_ASSERTION'});
  }
});

test('Neon physical edge receipt preserves the exact original failure and uses only the existing PNG samples',async()=>{
  const probes={edges:[[80,190],[160,190],[239,190],[239,206],[239,221],[160,221],[80,221],[80,206]]};
  const prefix='Neon Tooltip physical edge failure witness: ';
  const layout={sameTrigger:true,sameContent:true,filter:'none',shadow:'rgb(6, 182, 212) 0px 0px 10px 0px',stroke:[['2px','solid','rgb(8, 145, 178)']]};
  for(const kind of ['pass','edge','missing-edge','unrelated','layout-fault','reporter-fault']){
    const c=fixture({variant:'primary',effects:true,entry:true});
    if(kind==='unrelated')state(c,'ref','SPAN');
    else if(kind==='missing-edge')c.pixels.edges.pop();
    else if(kind!=='pass')c.pixels.edges[2]=[6,182,212,255];
    const events=[],reports=[];let strictError,reportedError;
    if(kind!=='pass'){
      try{verify(c);}catch(error){strictError=error;}
      assert.ok(strictError,'actual strict fixture failure');
    }
    const result=assertNeonTooltipPaintWithReceipt(c.state,c.pixels,c.expected,c.after,probes,{
      readLayout:async()=>{events.push('passive layout');if(kind==='layout-fault')throw Error('closed layout receiver');return layout;},
      reportFailure:(line,error)=>{events.push('report');reports.push(line);reportedError=error;if(kind==='reporter-fault')throw Error('closed diagnostic receiver');}
    });
    if(kind==='pass')assert.deepEqual(await result,verify(c));
    else await assert.rejects(result,error=>{
      assert.equal(error.code,strictError.code);
      assert.equal(error.operator,strictError.operator);
      assert.equal(error.message,strictError.message);
      if(!['unrelated'].includes(kind))assert.equal(error,reportedError,'the exact original assertion is reported and rethrown');
      return true;
    });
    if(kind==='pass'||kind==='unrelated'){assert.deepEqual(events,[]);assert.deepEqual(reports,[]);continue;}
    assert.deepEqual(events,['passive layout','report']);
    assert.equal(reports.length,1);
    assert.ok(reports[0].startsWith(prefix));
    const receipt=JSON.parse(reports[0].slice(prefix.length));
    assert.deepEqual(receipt.expected,c.expected);
    assert.deepEqual(receipt.computedEdge,c.state.edge);
    assert.deepEqual(receipt.box,c.state.box);
    assert.equal(receipt.dpr,c.state.dpr);
    assert.deepEqual(receipt.stroke,{widths:c.state.border,radii:c.state.radius});
    assert.deepEqual(receipt.samples,probes.edges.map((point,i)=>({point,rgba:c.pixels.edges[i]??null})));
    assert.deepEqual(receipt.before,c.state);
    assert.deepEqual(receipt.after,c.after);
    assert.deepEqual(receipt.layout,kind==='layout-fault'?{unavailable:'Error: closed layout receiver'}:layout);
  }
});

test('Neon ambient placement rejects the exact clipped powered scope and preserves intrinsic plus ambient trigger glow',()=>{
  const mode={width:1440,variant:'primary',effects:true,reduced:false,forced:false,entry:true};
  const box=[854.796875,447.5,1001.6875,483.5],tile=[859.796875,405.5,1106.390625,605.5];
  const hidden={box:tile,filter:'none',backdropFilter:'none',overflow:['hidden','hidden']};
  // Actual previous Chromium geometry and miss at all three left edge samples.
  // This unit receipt is not a substitute for the new mounted PNG/browser.
  const old={sameTrigger:true,sameContent:true,focus:true,focusVisible:true,box,
    placement:{nativeFixedWrapper:true,triggerOutsidePopup:true,
      triggerFilter:'drop-shadow(rgb(6, 182, 212) 0px 0px 5px)',
      ancestors:[{box:[891.796875,487.5,1074.390625,523.5],filter:'drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)',backdropFilter:'none',overflow:['visible','visible']},hidden],
      reachedDocument:true,hidden,leftNativeHits:[false,false,false]}};
  assert.throws(()=>assertNeonTooltipAmbientPlacement(old,mode),/no filtered containing ancestor/);
  const corrected=structuredClone(old);
  corrected.placement.ancestors[0].filter='none';
  corrected.placement.triggerFilter+=' drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)';
  corrected.placement.leftNativeHits=[true,true,true];
  assert.deepEqual(assertNeonTooltipAmbientPlacement(corrected,mode).leftNativeHits,[true,true,true]);
  for(const [apply,failure] of [
    [c=>{c.placement.nativeFixedWrapper=false;},/original native fixed sibling popup/],
    [c=>{c.placement.triggerOutsidePopup=false;},/original native fixed sibling popup/],
    [c=>{c.placement.reachedDocument=false;},/no filtered containing ancestor/],
    [c=>{c.placement.ancestors[0].backdropFilter='blur(2px)';},/no filtered containing ancestor/],
    [c=>{c.placement.hidden=null;},/original hidden tile spill boundary/],
    [c=>{c.placement.hidden.overflow=['visible','visible'];},/original hidden tile spill boundary/],
    [c=>{c.placement.triggerFilter='drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)';},/original intrinsic plus ambient trigger glow/],
    [c=>{c.placement.triggerFilter='drop-shadow(rgb(6, 182, 212) 0px 0px 5px)';},/original intrinsic plus ambient trigger glow/],
    [c=>{c.placement.triggerFilter=c.placement.triggerFilter.replace('12px','8px');},/actual ambient trigger shadow/],
    [c=>{c.box[0]=860;},/left edge protrudes/],
    [c=>{c.placement.leftNativeHits[0]=false;},/previously clipped left edge/],
    [c=>{c.placement.leftNativeHits[1]=false;},/previously clipped left edge/],
    [c=>{c.placement.leftNativeHits[2]=false;},/previously clipped left edge/],
  ]){
    const c=structuredClone(corrected);apply(c);assert.throws(()=>assertNeonTooltipAmbientPlacement(c,mode),failure);
  }
  const forced=structuredClone(corrected),forcedMode={...mode,width:320,reduced:true,forced:true,entry:false};
  assert.throws(()=>assertNeonTooltipAmbientPlacement(forced,forcedMode),/no added ambient glow in forced colors/);
  forced.placement.triggerFilter='drop-shadow(rgb(6, 182, 212) 0px 0px 5px)';
  assert.equal(assertNeonTooltipAmbientPlacement(forced,forcedMode).filteredAncestors,0);
  const off=structuredClone(corrected);
  off.placement.triggerFilter='none';
  assert.equal(assertNeonTooltipAmbientPlacement(off,{...mode,effects:false,entry:false}).filteredAncestors,0);
});

test('Neon placement failure receipt exposes actual trigger paint and preserves strict acceptance and error identity',async()=>{
  const verifyPlacement=neonBrowser.assertNeonTooltipAmbientPlacementWithReceipt??(async(layout,mode)=>assertNeonTooltipAmbientPlacement(layout,mode));
  const mode={width:1440,variant:'primary',effects:true,reduced:false,forced:false,entry:true};
  const hidden={box:[860,405,1106,605],filter:'none',backdropFilter:'none',overflow:['hidden','hidden']};
  const good={sameTrigger:true,sameContent:true,focus:true,focusVisible:true,box:[855,447,1002,484],
    placement:{nativeFixedWrapper:true,triggerOutsidePopup:true,triggerFilter:'drop-shadow(rgb(6, 182, 212) 0px 0px 5px) drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)',
      ancestors:[hidden],reachedDocument:true,hidden,leftNativeHits:[true,true,true]}};
  const prefix='Neon Tooltip ambient placement failure witness: ';
  const evidence={sameTrigger:true,focus:true,marker:true,filter:'drop-shadow(rgb(6, 182, 212) 0px 0px 5px)',
    transition:['all','0.15s','0s'],animations:[],ordinaryMedia:true,props:{'--tw-drop-shadow':'drop-shadow(0 0 5px rgb(6, 182, 212))'},rules:{matches:[],visited:3}};
  const events=[];
  assert.deepEqual(await verifyPlacement(good,mode,{readTrigger:()=>{events.push('read');return evidence;},reportFailure:()=>events.push('report')}),assertNeonTooltipAmbientPlacement(good,mode));
  assert.deepEqual(events,[],'success does not acquire additional diagnostic data');
  for(const kind of ['one-shadow','left-miss','read-fault','reporter-fault']){
    const bad=structuredClone(good);
    if(kind==='left-miss')bad.placement.leftNativeHits[0]=false;
    else bad.placement.triggerFilter=evidence.filter;
    let original,reported,receipt;try{assertNeonTooltipAmbientPlacement(bad,mode);}catch(error){original=error;}
    assert.ok(original,'strict placement must still fail');
    const calls=[];
    await assert.rejects(verifyPlacement(bad,mode,{
      readTrigger:async()=>{calls.push('read');if(kind==='read-fault')throw new Error('probe unavailable');return evidence;},
      reportFailure:(line,error)=>{calls.push('report');reported=error;assert.ok(line.startsWith(prefix));receipt=JSON.parse(line.slice(prefix.length));if(kind==='reporter-fault')throw new Error('reporter unavailable');}
    }),error=>{
      assert.equal(error,reported,'the original strict AssertionError object is rethrown');
      assert.equal(error.code,original.code);assert.equal(error.message,original.message);return true;
    });
    assert.deepEqual(calls,['read','report']);
    assert.deepEqual(receipt.expected,mode);assert.deepEqual(receipt.placement,bad.placement);
    assert.deepEqual(receipt.trigger,kind==='read-fault'?{unavailable:'Error: probe unavailable'}:evidence);
  }
  const bad=structuredClone(good);bad.placement.triggerFilter=evidence.filter;
  let original;try{assertNeonTooltipAmbientPlacement(bad,mode);}catch(error){original=error;}
  for(const readTrigger of [()=>{const cyclic={};cyclic.self=cyclic;return cyclic;},()=>{throw {toString(){throw new Error('unprintable diagnostic');}};}])
    await assert.rejects(verifyPlacement(bad,mode,{readTrigger,reportFailure:()=>assert.fail('unserializable receipt')}),error=>{
      assert.equal(error.code,original.code);assert.equal(error.message,original.message);return true;
    });
  let reported;
  await assert.rejects(verifyPlacement(bad,mode,{readTrigger:()=>evidence,reportFailure:async(_line,error)=>{reported=error;throw new Error('async reporter fault');}}),error=>error===reported);
});
