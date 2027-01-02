import assert from 'node:assert/strict';
import test from 'node:test';
import { assertCompactBadgePaint } from '../compact-badge-ink-browser.mjs';

function fixture(options={}){
  const mode={width:1440,variant:'default',forced:false,reduced:false,...options};
  const palette={default:[100,116,139,255],primary:[6,182,212,255],destructive:[239,68,68,255]};
  const white=[255,255,255,255],black=[0,0,0,255],accent=palette[mode.variant];
  const paired=mode.variant==='default'?white:black;
  const fill=mode.forced?white:accent,ink=mode.forced?black:paired;
  const mix=fill.map((c,i)=>i===3?255:Math.round((c+ink[i])/2));
  const state={same:true,tag:'DIV',ref:'DIV',role:null,tabIndex:null,kind:'solid',size:'md',label:'New',plain:true,hit:true,
    dpr:1,viewport:[mode.width,900],forced:mode.forced,reduced:mode.reduced,pending:false,variant:mode.variant==='destructive'?'destructive':'default',
    page:mode.width,box:[80,90,132,114],display:'flex',bgImage:'none',clip:'none',radius:'0px',font:'700',transform:'none',
    shadow:'none',stroke:'0px',adjust:'auto',pseudos:['none','normal'],ancestors:[['1','none','normal','visible','none']],
    border:Array.from({length:4},()=>['1px','solid',[...(mode.forced?black:accent)]]),
    accent:[...accent],paired:[...paired],danger:[...palette.destructive],system:[[...white],[...black]],fill:[...fill],ink:[...ink],textFill:[...paired]};
  const rows=Array.from({length:4},()=>({left:[...fill],right:[...fill],pixels:[[...fill],[...ink],[...ink],[...mix],[...fill],[...ink],[...fill],[...fill]]}));
  return {state,mode,rows,after:structuredClone(state)};
}
const prove=c=>assertCompactBadgePaint(c.state,c.rows,c.mode,c.after);

test('Compact Badge accepts actual-qualified stock and danger colors with physical glyphs in ordinary/reduced and native forced states',()=>{
  for(const mode of [{},{variant:'primary'},{variant:'primary',width:320,reduced:true},{variant:'destructive',width:320,reduced:true},{variant:'default',width:320,forced:true,reduced:true}]){
    const valid=fixture(mode),receipt=prove(valid);
    assert.ok(receipt.pair>=4.5&&receipt.legible>=5&&receipt.max>=4.5);
  }
});
test('Compact Badge rejects missing native state, wrong computed pair, unrelated pixel, weak glyph or missing backing',()=>{
  for(const [mutate,failure] of [
    [c=>{c.state.same=c.after.same=false;},/original passive native label/],
    [c=>{c.state.role=c.after.role='button';},/original passive native label/],
    [c=>{c.state.ref=c.after.ref='SPAN';},/original passive native label/],
    [c=>{c.state.tabIndex=c.after.tabIndex='0';},/original passive native label/],
    [c=>{c.state.plain=c.after.plain=false;},/original passive native label/],
    [c=>{c.state.dpr=c.after.dpr=2;},/native responsive state/],
    [c=>{c.state.pending=c.after.pending=true;},/native responsive state/],
    [c=>{c.state.box[3]=c.after.box[3]=120;},/stock 24px height/],
    [c=>{c.state.page=c.after.page=1500;},/contained native box/],
    [c=>{c.state.pseudos=c.after.pseudos=['"paint"','none'];},/isolated actual glyph paint/],
    [c=>{c.state.ancestors=c.after.ancestors=[];},/isolated actual glyph paint/],
    [c=>{c.state.ancestors=c.after.ancestors=[['0.8','none','normal','visible','none']];},/isolated actual glyph paint/],
    [c=>{c.after.box[0]++;},/same native state/],
    [c=>{c.state.accent=c.after.accent=[6,182,212,255];},/actual selected provider palette/],
    [c=>{c.state.ink=c.after.ink=c.state.fill;},/exact authored\/system measured pair/],
    [c=>{c.state.border[0][0]=c.after.border[0][0]='0px';},/original native 1px square border role/],
    [c=>{c.state.border[1][1]=c.after.border[1][1]='dashed';},/original native 1px square border role/],
    [c=>{c.state.border[2][2]=c.after.border[2][2]=[0,0,0,255];},/original native 1px square border role/],
    [c=>{c.state.textFill=c.after.textFill=c.state.fill;},/ordinary used label ink/],
    [c=>{c.rows[0].left=[101,116,139,200];},/actual row backing/],
    [c=>{c.rows[0].right=[80,116,139,255];},/actual row backing/],
    [c=>{c.rows[0].pixels.pop();},/native glyph crop/],
    [c=>{c.rows[0].pixels[1]=[255,255,255,192];},/opaque physical pixel/],
    [c=>{c.rows[0].pixels[1]=[90,180,200,255];},/unrelated physical glyph/],
    [c=>{for(const row of c.rows)row.pixels=row.pixels.map(()=>[...c.state.fill]);},/physically legible glyph/],
    [c=>{for(const row of c.rows)row.pixels=row.pixels.map(()=>[175,185,197,255]);},/physically legible glyph/],
  ]){
    const c=fixture();mutate(c);assert.throws(()=>prove(c),failure);
  }
  const wrongSystem=fixture({width:320,forced:true,reduced:true});
  wrongSystem.state.ink=wrongSystem.after.ink=[2,0,0,255];
  assert.throws(()=>prove(wrongSystem),/exact authored\/system measured pair/);
  const missingForced=fixture({width:320,forced:true,reduced:true});
  for(const row of missingForced.rows)row.pixels=row.pixels.map(()=>[...missingForced.state.fill]);
  assert.throws(()=>prove(missingForced),/physically legible glyph/);
});
