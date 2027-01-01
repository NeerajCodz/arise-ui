import assert from 'node:assert/strict';
import test from 'node:test';
import { assertArchiveReceipt, assertArchivePaint, assertArchiveFrameShape } from '../archive-index-browser.mjs';

test('Archive Index receipt rejects synthetic actions, wrong native state and wrong range', () => {
  const ids=['first','previous','1','2','3','4','5','ellipsis-end','9','next','last'];
  const receipt={
    same:true, original:true, path:'/ui/pagination', native:['NAV','navigation','Archive record pages',true,'UL','list',true],
    width:320,dpr:1,page:1,status:['status','polite','true','Record 1 of 9','Archive opened'],
    current:['1'], gaps:[['ellipsis-end','SPAN','true']],
    rows:ids.filter(id=>!id.startsWith('ellipsis')).map(id=>({id,tag:'BUTTON',type:'button',slot:/^\d+$/.test(id)?'pagination-link':'pagination-'+id,
      label:/^\d+$/.test(id)?'Page '+id:({first:'First page',previous:'Previous page',next:'Next page',last:'Last page'})[id],
      tab:0,disabled:['first','previous'].includes(id),nativeDisabled:false,current:id==='1'})),
    sequence:ids, focus:['first',true,'solid','2px','2px'],
    events:[{type:'keydown',key:'Enter',owner:'first',trusted:true},{type:'click',key:null,owner:'first',trusted:true}],
  };
  const expected={page:1,focus:'first',action:'Enter',owner:'first',from:0};
  assert.doesNotThrow(()=>assertArchiveReceipt(receipt,expected));
  for(const mutate of [
    s=>s.same=false,s=>s.original=false,s=>s.path='/archive',s=>s.native[0]='DIV',
    s=>s.native[3]=false,s=>s.rows[0].nativeDisabled=true,s=>s.rows[0].tab=-1,s=>s.rows[0].disabled=false,
    s=>s.rows[2].slot='custom-link',s=>s.current=['2'],s=>s.sequence.splice(7,1),s=>s.gaps[0][2]='false',
    s=>s.status[3]='Record 2 of 9',s=>s.focus[1]=false,s=>s.focus[4]='0px',
    s=>s.events[0].trusted=false,s=>s.events[1].trusted=false,s=>s.events.push(s.events[1]),
    s=>s.events[1].owner='previous',
  ]) {const wrong=structuredClone(receipt);mutate(wrong);assert.throws(()=>assertArchiveReceipt(wrong,expected),{code:'ERR_ASSERTION'});}
});

test('Archive Index actual focus and current marker need geometric opaque contrast and native roles', () => {
  const canvas=[255,255,255,255], highlight=[0,0,0,204], painted=[51,51,51,255];
  const state={same:true,forced:true,reduced:false,viewport:[320,900,1],
    focus:['first',true,'solid','2px','2px'],page:1,
    focusBox:[32,100,76,144],markBox:[105,178,121,181],markParent:[91,140,135,186],markVisible:true,
    focusInk:highlight,markInk:highlight,focusBacking:canvas,markBacking:canvas,system:[highlight,canvas],
    roles:[true,true,true,true],nativeColorAdjust:['auto','none']};
  const good={before:state,after:structuredClone(state),
    coordinates:{focus:[[54,94],[54,95],[54,96],[54,97],[54,98],[54,99]],mark:[[113,177],[113,178],[113,179],[113,180],[113,181]]},
    focusPixels:[canvas,canvas,painted,painted,canvas,canvas],markPixels:[canvas,painted,painted,painted,canvas]};
  const result=assertArchivePaint(good);assert.ok(result.focus>=3&&result.mark>=3);
  for(const mutate of [
    r=>r.after.page=2,
    ...[
      s=>s.same=false,s=>s.page=2,s=>s.focus[0]='previous',s=>s.focus[4]='0px',
      s=>s.roles[0]=false,s=>s.system[0]=[1,1,1,204],s=>s.system[1]=[250,250,250,255],
      s=>s.nativeColorAdjust[1]='auto',s=>s.viewport[2]=2,s=>s.markVisible=false,
    ].map(mutate=>r=>{mutate(r.before);r.after=structuredClone(r.before);}),
    r=>r.coordinates.focus[0][1]++,r=>r.coordinates.mark[1][0]++,
    r=>r.focusPixels[3]=canvas,r=>r.focusPixels[1]=painted,r=>r.markPixels[2]=canvas,
    r=>r.markPixels[0]=[1,1,1,255],r=>r.markPixels[2]=[51,51,51,204],
  ]) {const wrong=structuredClone(good);mutate(wrong);assert.throws(()=>assertArchivePaint(wrong),{code:'ERR_ASSERTION'});}
  const weak=structuredClone(good);
  weak.before.focusInk=weak.before.markInk=weak.before.system[0]=[220,220,220,204];
  weak.after=structuredClone(weak.before);
  weak.focusPixels=[canvas,canvas,[227,227,227,255],[227,227,227,255],canvas,canvas];
  weak.markPixels=[canvas,[227,227,227,255],[227,227,227,255],[227,227,227,255],canvas];
  assert.throws(()=>assertArchivePaint(weak),/physical contrast/);
  const normal=structuredClone(good);normal.before.forced=false;normal.before.system=null;normal.before.roles=[false,false,false,false];
  normal.before.focusInk=normal.before.markInk=[51,51,51,255];normal.after=structuredClone(normal.before);
  assert.ok(assertArchivePaint(normal).focus>=3);
});

test('Archive records input transparency separately from the real cut fill and hollow ring', () => {
  // The actual initial 1440px Chrome receipt from run 53099311566 rejected
  // this outer cut fill because the snapshot placed it in pointer-events' slot.
  const outer="polygon(clamp(0px, 12px, 50%) 0px, calc(100% - clamp(0px, 12px, 50%)) 0px, 100% clamp(0px, 12px, 50%), 100% calc(100% - clamp(0px, 12px, 50%)), calc(100% - clamp(0px, 12px, 50%)) 100%, clamp(0px, 12px, 50%) 100%, 0px calc(100% - clamp(0px, 12px, 50%)), 0px clamp(0px, 12px, 50%), clamp(0px, 12px, 50%) 0px)";
  // Model the pseudo ring using the same actual outer contour followed by a
  // distinct inner contour; the hosted physical outline witness still runs.
  const contour=outer.slice('polygon('.length,-1);
  const ring='polygon(evenodd, '+contour+', 13px 1px, 1px 13px, 13px 1px)';
  const frame=['none','none',ring,'rgb(255, 255, 255)','0s',outer];
  assert.doesNotThrow(()=>assertArchiveFrameShape(frame));
  for(const mutate of [
    f=>f[0]='auto',f=>f[5]='none',f=>f[2]='none',
    f=>f[5]='polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)',
    f=>f[2]='polygon(evenodd, 0px 0px, 100% 0px, 100% 100%, 0px 100%, 1px 1px, 99% 99%)',
    f=>f[2]='polygon(evenodd, '+contour+')',
  ]) {const wrong=[...frame];mutate(wrong);assert.throws(()=>assertArchiveFrameShape(wrong),{code:'ERR_ASSERTION'});}
});
