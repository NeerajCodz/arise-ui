import assert from 'node:assert/strict';
import test from 'node:test';
import { assertTerminalFieldPaint, assertTerminalHostEffects, rethrowTerminalUnderlineFailure, probePoints } from '../terminal-window-input-browser.mjs';
import * as terminalInputBrowser from '../terminal-window-input-browser.mjs';

const green=[51,255,102,255],muted=[81,246,138,255],dim=[13,69,32,255],black=[0,0,0,255],white=[255,255,255,255],highlight=[5,0,72,204],composite=[55,51,109,255],back=[25,49,59,255];
const over=(s,b)=>[...b.slice(0,3).map((n,i)=>Math.round((s[i]*s[3]+n*(255-s[3]))/255)),255];
function fixture({width=1440,focused=false,typed='',forced=false,reduced=false,visual='outline'}={}){
  const settings={width,focused,typed,forced,reduced,visual},tint=[51,255,102,13],face=forced?white:focused?over(tint,back):back,under=forced?black:focused?green:[51,255,102,128],ink=forced?black:typed?green:muted,quiet=forced?white:back;
  const s={same:true,tag:'INPUT',type:'text',visual,name:'command',ref:'INPUT',linked:true,label:'Terminal command',ariaLabel:'terminal-window text input',form:true,data:[['command',typed]],
    disabled:false,readOnly:false,typed,placeholder:'Enter text...',showing:typed==='',width,height:700,page:width,dpr:1,scroll:[0,0],box:[30,100,250,140],focused,actualFocus:focused,hit:true,forced,reduced,effects:false,opaqueAncestors:true,
    background:forced?white:focused?tint:[0,0,0,0],ink:forced?black:green,placeholderInk:forced?black:muted,placeholderOpacity:1,palette:[green,muted],system:[white,black,highlight,white],
    border:['0px','0px','2px','0px'],underline:under,radius:Array(4).fill('0px'),outline:focused?['solid','2px','2px']:['none','0px','0px'],focusInk:forced?highlight:green,padding:[12,12],fontSize:14,letterSpacing:1.4,image:'none',after:'none',shadow:'none',adjust:forced?'none':'auto',pending:false,events:[]};
  const p={columns:Array.from({length:3},()=>[over(under,face),over(under,face),face,quiet]),focus:Array.from({length:2},()=>({ink:focused?(forced?[composite,composite]:[green,green]):[quiet,quiet],gap:[quiet,quiet],quiet:[quiet,quiet,quiet]})),
    rows:Array.from({length:12},(_,y)=>({backgrounds:[face,face,face],samples:Array.from({length:10},(_,x)=>({pos:[44+x,108+y],pixel:x<3&&y<3?ink:face}))}))};
  return {s,p,settings};
}
test('Terminal original native physical receipt accepts rest, typed, reduced and independently composed forced focus',()=>{
  for(const settings of [{},{focused:true},{focused:true,typed:'A'},{width:320,focused:true,reduced:true},{width:320,focused:true,reduced:true,forced:true}]){
    const f=fixture(settings),result=assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));
    assert.ok(result.glyph>=4.5&&result.underline>=3&&result.glyphSamples>=8);
    if(settings.focused)assert.ok(result.focus>=3);
    if(settings.forced){assert.equal(result.glyph,21);assert.equal(result.underline,21);assert.equal(result.focus,11.31);}
  }
});
test('Terminal placeholder source-over rejects missing/caret-only/dim glyphs and false native border, focus, role or form receipts',()=>{
  const mutations=[
    f=>f.s.same=false,f=>f.s.tag='DIV',f=>f.s.type='search',f=>f.s.ref='DIV',f=>f.s.linked=false,f=>f.s.form=false,
    f=>f.s.data=[['command','other']],f=>f.s.typed='wrong',f=>f.s.placeholderOpacity=.5,f=>f.s.placeholderInk=dim,f=>f.s.ink=dim,
    f=>f.s.focused=false,f=>f.s.actualFocus=false,f=>f.s.hit=false,f=>f.s.box[3]+=3,f=>f.s.border[2]='1px',
    f=>f.s.radius[0]='4px',f=>f.s.background=back,f=>f.s.underline=white,f=>f.s.outline=['none','0px','0px'],
    f=>f.s.focusInk=black,f=>f.s.adjust='auto',f=>f.p.columns[0][0]=white,f=>f.p.columns[0][2]=black,
    f=>f.p.focus[0].ink[0]=highlight,f=>f.p.focus[0].ink[1]=black,f=>f.p.focus[0].gap[1]=black,f=>f.p.focus[1].quiet[1]=back,
    f=>f.p.rows.forEach(row=>row.samples.forEach(p=>p.pixel=white)),
    f=>f.p.rows.forEach((row,y)=>row.samples.forEach((p,x)=>p.pixel=x===0?black:white)),
    f=>f.p.rows.forEach(row=>row.samples.forEach(p=>p.pixel=dim)),
    f=>f.s.effects=true,f=>f.s.opaqueAncestors=false,f=>f.s.shadow='rgb(0, 0, 0) 0px 0px 10px 0px',
    f=>f.s.pending=true,f=>f.s.page=321
  ];
  for(const [i,mutate] of mutations.entries()){
    const f=fixture({width:320,focused:true,forced:true,reduced:true});mutate(f);
    assert.throws(()=>assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s)),undefined,'adverse original physical receipt '+i);
  }
  const wrong=fixture({focused:true}),stale=structuredClone(wrong.s);stale.box[0]++;
  assert.throws(()=>assertTerminalFieldPaint(wrong.s,wrong.p,wrong.settings,stale),/same full native observation/);
  const rest=fixture(),bad=structuredClone(rest.p);bad.rows.forEach(row=>row.samples.forEach(p=>p.pixel=muted.map((v,i)=>i===3?255:Math.round(v*.25+back[i]*.75))));
  assert.throws(()=>assertTerminalFieldPaint(rest.s,bad,rest.settings,structuredClone(rest.s)),/real high-coverage native glyph/);
});
test('Terminal enabled native ordinary glow stays exact and reduced/forced disable only generated host effect',()=>{
  const base={effects:true,forced:false,reduced:false,pending:false,after:'none',shadow:'rgba(51, 255, 102, 0.1) 0px 0px 10px 0px'};
  assert.doesNotThrow(()=>assertTerminalHostEffects(base));
  for(const quiet of [{...base,reduced:true,shadow:'none'},{...base,forced:true,shadow:'none'},{...base,effects:false,shadow:'none'}])
    assert.doesNotThrow(()=>assertTerminalHostEffects(quiet));
  for(const wrong of [{...base,reduced:true},{...base,forced:true},{...base,effects:false},{...base,after:'""'},{...base,pending:true},{...base,shadow:'none'},{...base,shadow:'rgba(51, 255, 102, 0.1) 0px 0px 12px 0px'}])
    assert.throws(()=>assertTerminalHostEffects(wrong));
});

test('Terminal failed forced underside traces the same original PNG without accepting shifted or missing physical paint',async()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true});
  // Exact original source-over contract fails at the first of two bottom
  // samples. An additional black pixel one row below must not turn it green.
  f.p.columns[1][0]=white;
  let original;
  try{assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));}catch(error){original=error;}
  assert.equal(original?.message,'Terminal native 320 focus placeholder actual 2px original source-over underline');
  const originalStack=original.stack,originalMessage=original.message;
  const points={columns:[48,140,232].map(x=>[138,139,137,141].map(y=>[x,y]))};
  const expectedDepth=[48,140,232].map(x=>Array.from({length:11},(_,i)=>[x,135+i]));
  const before=structuredClone(f.p),reports=[];let reads=0;
  const readDepth=async profile=>{
    reads++;assert.deepEqual(profile,expectedDepth);
    return {columns:profile.map((positions,column)=>positions.map(([x,y])=>{
      const originalIndex=points.columns[column].findIndex(([px,py])=>px===x&&py===y);
      if(originalIndex>=0)return f.p.columns[column][originalIndex];
      return column===1&&y===140?black:white;
    }))};
  };
  await assert.rejects(rethrowTerminalUnderlineFailure(original,f.s,f.p,f.settings,points,readDepth,receipt=>reports.push(receipt)),
    caught=>caught===original&&caught.stack===originalStack&&caught.message===originalMessage);
  assert.equal(reads,1);assert.equal(reports.length,1);
  const receipt=reports[0];
  assert.deepEqual(receipt.box,f.s.box);assert.deepEqual(receipt.underline,f.s.underline);
  assert.deepEqual(receipt.background,f.s.background);assert.deepEqual(receipt.system,f.s.system);
  assert.deepEqual(receipt.originalColumns,points.columns.map((coordinates,i)=>({coordinates,pixels:f.p.columns[i]})));
  assert.deepEqual(receipt.depthColumns.map(row=>row.coordinates),expectedDepth);
  assert.deepEqual(receipt.depthColumns[1].pixels[3],white); // y138: original failed
  assert.deepEqual(receipt.depthColumns[1].pixels[4],black); // y139: original passed
  assert.deepEqual(receipt.depthColumns[1].pixels[5],black); // y140: new diagnosis only
  assert.deepEqual(f.p,before,'original receipt remained unchanged');
});
test('Terminal underline diagnostic ignores other failures and cannot replace the exact original failure',async()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true}),points={columns:[48,140,232].map(x=>[138,139,137,141].map(y=>[x,y]))};
  f.p.columns[1][0]=white;
  let original;try{assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));}catch(error){original=error;}
  assert.ok(original);
  for(const [error,settings] of [[new Error('different physical assertion'),f.settings],[original,{...f.settings,forced:false}],[original,{...f.settings,width:1440}],[original,{...f.settings,typed:'A'}]]){
    let calls=0;await assert.rejects(rethrowTerminalUnderlineFailure(error,f.s,f.p,settings,points,async()=>{calls++;},()=>{calls++;}),caught=>caught===error);
    assert.equal(calls,0,'unrelated witness should not be sampled or reported');
  }
  const reports=[];
  await assert.rejects(rethrowTerminalUnderlineFailure(original,f.s,f.p,f.settings,points,async()=>{throw Error('fixture decoder absent');},receipt=>reports.push(receipt)),caught=>caught===original);
  assert.equal(reports.length,1);assert.match(reports[0].unavailable,/fixture decoder absent/);
  await assert.rejects(rethrowTerminalUnderlineFailure(original,f.s,f.p,f.settings,points,async()=>({columns:[]}),()=>{throw Error('fixture logger absent');}),caught=>caught===original);
});

test('Terminal underside and top outline use nearest 1-DPR native edges while preserving the exact left probes',()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true});
  for(const [bottom,snap] of [[541,541],[541.25,541],[541.484375,541],[541.5,542],[541.59375,542],[541.75,542],[542,542]]){
    f.s.box=[28,bottom-40,277,bottom];
    const points=probePoints(f.s);
    assert.deepEqual(points.columns,[46,152,259].map(x=>[snap-2,snap-1,snap-3,snap+1].map(y=>[x,y])));
    const top=bottom-40,topSnap=snap-40,y=Math.floor(top+20);
    assert.deepEqual(points.focus,[
      {ink:[[24,y],[25,y]],gap:[[26,y],[27,y]],quiet:[[23,y],[22,y],[21,y]]},
      {ink:[[152,topSnap-4],[152,topSnap-3]],gap:[[152,topSnap-2],[152,topSnap-1]],quiet:[[152,topSnap-5],[152,topSnap-6],[152,topSnap-7]]}
    ],'native focus top snaps while exact left coordinates stay unchanged');
  }
});
test('Terminal original narrow forced PNG underside depth proves both physical 2px rows without searching for paint',()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true});
  // Raw run 53233162318: all three x columns have this exact original PNG
  // y536..546 depth. Other fixture roles remain the existing strict oracle.
  f.s.box=[28,501.59375,277,541.59375];
  const profile=[white,white,white,white,black,black,white,white,composite,composite,white];
  const coordinates=probePoints(f.s).columns;
  const measured=(depths)=>coordinates.map((positions,i)=>positions.map(([x,y])=>{
    assert.equal(x,[46,152,259][i]);assert.ok(y>=536&&y<=546);return depths[i][y-536];
  }));
  const depths=()=>Array.from({length:3},()=>structuredClone(profile));
  f.p.columns=measured(depths());
  const receipt=assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));
  assert.equal(receipt.underline,21);
  assert.deepEqual(coordinates,[46,152,259].map(x=>[540,541,539,543].map(y=>[x,y])));
  assert.ok(receipt.glyph>=4.5&&receipt.focus>=3);
  const mutations=[
    d=>d[0][4]=white, // one missing physical row
    d=>{d[1][3]=black;d[1][5]=white;}, // shifted upward
    d=>{d[2][4]=white;d[2][6]=black;}, // shifted downward
    d=>{d[2][4]=white;d[2][5]=white;}, // no underside
    d=>d[1][5]=composite, // wrong actual native role
    d=>d[1][3]=black, // incorrect independent interior backing
    d=>d[0][7]=black, // incorrect independent exterior backing
  ];
  for(const mutate of mutations){
    const bad=depths();mutate(bad);f.p.columns=measured(bad);
    assert.throws(()=>assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s)),
      /actual 2px original source-over underline|independent actual Field and Canvas/);
  }
  const low=fixture({width:320,focused:true,reduced:true});
  low.p.columns=Array.from({length:3},()=>[green,green,green,green]);
  assert.throws(()=>assertTerminalFieldPaint(low.s,low.p,low.settings,structuredClone(low.s)),/actual native underline\/backing contrast/);
});
test('Terminal failure-only same-PNG depth centers on the identical rounded bottom boundary and keeps the original assertion',async()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true});
  f.s.box=[28,501.59375,277,541.59375];f.p.columns[0][0]=white;
  let original;try{assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));}catch(error){original=error;}
  assert.equal(original?.message,'Terminal native 320 focus placeholder actual 2px original source-over underline');
  const points=probePoints(f.s),reports=[];
  const expected=[46,152,259].map(x=>Array.from({length:11},(_,i)=>[x,537+i]));
  await assert.rejects(rethrowTerminalUnderlineFailure(original,f.s,f.p,f.settings,points,async profile=>{
    assert.deepEqual(profile,expected);return {columns:profile.map(positions=>positions.map(()=>white))};
  },receipt=>reports.push(receipt)),caught=>caught===original);
  assert.deepEqual(reports[0].depthColumns.map(row=>row.coordinates),expected);
  assert.deepEqual(reports[0].originalColumns,points.columns.map((coordinates,i)=>({coordinates,pixels:f.p.columns[i]})));
});

test('Terminal original forced focus gap failure reports complete original left/top profiles without accepting alternative paint',async()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true});
  // Raw job 164854666933 reached this exact focus-gap assertion only
  // after passing the strict corrected underside. The previous actual
  // fractional box is used for a controlled focus fixture; the focus
  // pixels below are synthetic until the next original hosted PNG.
  f.s.box=[28,501.59375,277,541.59375];
  f.p.focus[1].gap[0]=composite;
  let original;try{assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));}catch(error){original=error;}
  assert.equal(original?.message,'Terminal native 320 focus placeholder independent system Canvas and actual clear gap');
  assert.equal(typeof terminalInputBrowser.rethrowTerminalFocusGapFailure,'function');
  const stack=original.stack,after=structuredClone(f.s),points=probePoints(f.s),before=structuredClone(f.p);
  const expected=[Array.from({length:13},(_,i)=>[20+i,521]),Array.from({length:13},(_,i)=>[152,493+i])];
  let reads=0,reports=[];
  const makeDepth=profiles=>({columns:profiles.map((coords,i)=>coords.map(point=>{
    for(const k of ['ink','gap','quiet']){
      const at=points.focus[i][k].findIndex(([x,y])=>x===point[0]&&y===point[1]);
      if(at>=0)return f.p.focus[i][k][at].slice();
    }
    return white.slice();
  }))});
  await assert.rejects(terminalInputBrowser.rethrowTerminalFocusGapFailure(original,f.s,f.p,f.settings,after,points,async profiles=>{
    reads++;assert.deepEqual(profiles,expected);return makeDepth(profiles);
  },receipt=>reports.push(receipt)),caught=>caught===original&&caught.stack===stack);
  assert.equal(reads,1);assert.equal(reports.length,1);
  const receipt=reports[0];
  assert.deepEqual([receipt.before,receipt.after],[f.s,after]);assert.equal(receipt.error,original.message);
  assert.deepEqual(receipt.depthProfiles.map(row=>row.coordinates),expected);
  assert.deepEqual(receipt.depthProfiles.map(row=>row.side),['left','top']);
  assert.deepEqual(receipt.originalFocus.map(row=>row.coordinates),points.focus);
  assert.deepEqual(receipt.originalFocus.map(row=>row.pixels),f.p.focus);
  assert.deepEqual(receipt.depthProfiles.map(row=>row.pixels),makeDepth(expected).columns);
  assert.deepEqual(f.p,before,'diagnostic must not alter original physical samples');
  assert.throws(()=>assertTerminalFieldPaint(f.s,f.p,f.settings,after),/independent system Canvas and actual clear gap/);
  for(const [error,settings] of [[new Error('unrelated'),f.settings],[original,{...f.settings,forced:false}],[original,{...f.settings,width:1440}],[original,{...f.settings,reduced:false}],[original,{...f.settings,typed:'A'}]]){
    let calls=0;await assert.rejects(terminalInputBrowser.rethrowTerminalFocusGapFailure(error,f.s,f.p,settings,after,points,async()=>{calls++;},()=>{calls++;}),caught=>caught===error);
    assert.equal(calls,0,'unrelated failure or phase does not decode a diagnostic');
  }
  for(const decoder of [
    async()=>({columns:[]}),
    async profiles=>{const value=makeDepth(profiles);value.columns[0][4]=[0,0,0,0];return value;},
    async profiles=>{const value=makeDepth(profiles);value.columns[1][4]=black;return value;},
    async()=>{throw Error('original PNG decode failure');},
  ]){
    reports=[];await assert.rejects(terminalInputBrowser.rethrowTerminalFocusGapFailure(original,f.s,f.p,f.settings,after,points,decoder,r=>reports.push(r)),caught=>caught===original);
    assert.equal(reports.length,1);assert.ok(reports[0].unavailable&&!reports[0].depthProfiles);
  }
  reports=[];const stale=structuredClone(after);stale.focused=false;
  await assert.rejects(terminalInputBrowser.rethrowTerminalFocusGapFailure(original,f.s,f.p,f.settings,stale,points,async()=>{throw Error('unexpected decode');},r=>reports.push(r)),caught=>caught===original);
  assert.match(reports[0].unavailable,/same complete native observation/);
  await assert.rejects(terminalInputBrowser.rethrowTerminalFocusGapFailure(original,f.s,f.p,f.settings,after,points,async profiles=>makeDepth(profiles),()=>{throw Error('logger failure');}),caught=>caught===original);
});


test('Terminal original forced 320 PNG top and left profiles prove exact focus and gap after native top rounding',()=>{
  const f=fixture({width:320,focused:true,forced:true,reduced:true});
  // Actual job 164859640879 same original PNG. Only focus pixels below
  // are the measured profiles; other independent fixture fields are
  // controlled, not a claim of complete mounted glyph/underline acceptance.
  f.s.box=[28,501.59375,277,541.59375];
  const leftProfile=[white,white,white,white,composite,composite,white,white,white,white,white,white,white];
  const topProfile=[white,white,white,white,white,composite,composite,white,white,white,white,white,white];
  const depths=()=>structuredClone([leftProfile,topProfile]);
  const readFocus=(profile,geometry)=>geometry.map((row,i)=>Object.fromEntries(Object.entries(row).map(([role,coordinates])=>[role,coordinates.map(([x,y])=>{
    assert.equal(i===0?y:x,i===0?521:152);
    const at=(i===0?x-20:y-493);assert.ok(at>=0&&at<13);
    return profile[i][at];
  })])));
  const corrected=probePoints(f.s).focus;
  assert.deepEqual(corrected,[
    {ink:[[24,521],[25,521]],gap:[[26,521],[27,521]],quiet:[[23,521],[22,521],[21,521]]},
    {ink:[[152,498],[152,499]],gap:[[152,500],[152,501]],quiet:[[152,497],[152,496],[152,495]]},
  ]);
  const original=structuredClone(corrected);
  original[1]={ink:[[152,497],[152,498]],gap:[[152,499],[152,500]],quiet:[[152,496],[152,495],[152,494]]};
  f.p.focus=readFocus(depths(),original);
  assert.throws(()=>assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s)),/independent system Canvas and actual clear gap/);
  f.p.focus=readFocus(depths(),corrected);
  const receipt=assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s));
  assert.equal(receipt.focus,11.31);
  assert.deepEqual(receipt.actualFocus,[[composite,composite],[composite,composite]]);
  for(const mutate of [
    d=>{d[1][5]=white;}, // missing first actual outline row
    d=>{d[1][6]=white;}, // missing second actual outline row
    d=>{d[1][4]=composite;d[1][6]=white;}, // shifted one row outward
    d=>{d[1][5]=white;d[1][7]=composite;}, // shifted one row inward
    d=>{d[1][5]=black;}, // wrong independently resolved native role
    d=>{d[1][8]=composite;}, // painted two-pixel gap
    d=>{d[1][4]=black;}, // wrong independent Canvas exterior
    d=>{d[0][4]=white;}, // lost original left focus acceptance
  ]){
    const bad=depths();mutate(bad);f.p.focus=readFocus(bad,corrected);
    assert.throws(()=>assertTerminalFieldPaint(f.s,f.p,f.settings,structuredClone(f.s)),
      /actual clear gap|actual two source-over role pixels/);
  }
  const low=fixture({width:320,focused:true,forced:true,reduced:true});
  const tooLight=[240,240,240,255];low.s.focusInk=tooLight;low.s.system[2]=tooLight;
  low.p.focus.forEach(row=>{row.ink=[tooLight,tooLight];});
  assert.throws(()=>assertTerminalFieldPaint(low.s,low.p,low.settings,structuredClone(low.s)),/genuine native two-pixel focus and quiet gap contrast/);
});
