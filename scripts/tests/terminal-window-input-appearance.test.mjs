import assert from 'node:assert/strict';
import test from 'node:test';
import { assertTerminalFieldPaint, assertTerminalHostEffects, rethrowTerminalUnderlineFailure } from '../terminal-window-input-browser.mjs';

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
