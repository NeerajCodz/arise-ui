import assert from 'node:assert/strict';
import test from 'node:test';
import { assertEnergyShieldBadgePaint } from '../energy-shield-badge-ink-browser.mjs';

const mint=[66,255,205,255],dark=[0,0,0,255],line=[0,170,255,255],white=[255,255,255,255],normal=[100,116,139,255],primary=[6,182,212,255];
function receipt({width=1440,variant='default',forced=false,reduced=false}={}){
  const fill=forced?white:mint,ink=dark,border=forced?dark:line;
  const s={same:true,tag:'DIV',ref:'DIV',role:null,tabIndex:null,kind:'solid',size:'md',label:'New',plain:true,hit:true,
    dpr:1,viewport:[width,900],forced,reduced,pending:false,variant:'default',page:width,box:[50,100,110,124],
    display:'flex',bgImage:'none',clip:'none',radius:['0px','0px','0px','0px'],font:'700',transform:'uppercase',shadow:'none',stroke:'0px',adjust:forced?'none':'auto',
    pseudos:['none','none'],ancestors:[['1','none','normal','visible','none']],accent:variant==='default'?normal:primary,plasma:mint,paired:dark,plasmaBorder:line,
    system:[white,dark],fill,ink,textFill:ink,border:Array.from({length:4},()=>['1px','solid',border]),transition:forced||reduced?'none':'color, background-color, border-color'};
  const rows=Array.from({length:4},()=>({left:fill,right:fill,pixels:Array.from({length:10},(_,i)=>i<2?ink:fill)}));
  return {s,rows,expected:{width,variant,forced,reduced},after:structuredClone(s)};
}
const verify=({s,rows,expected,after})=>assertEnergyShieldBadgePaint(s,rows,expected,after);
test('Energy Shield passive native badge accepts only actual qualified fixed mint/system glyph receipts',()=>{
  for(const args of [{},{variant:'primary'},{width:320,variant:'primary'},{width:320,variant:'primary',reduced:true},{width:320,forced:true,reduced:true}]){
    const value=verify(receipt(args));assert.ok(value.pair>=16.4&&value.legible===8);
  }
});
test('Energy Shield actual passive glyph oracle rejects substituted role, geometry, palette, media, backing and paint',()=>{
  const mutations=[
    f=>{f.s.same=false;f.after.same=false;},
    f=>{f.s.ref='SPAN';f.after.ref='SPAN';},
    f=>{f.s.role='button';f.after.role='button';},
    f=>{f.s.tabIndex='0';f.after.tabIndex='0';},
    f=>{f.s.plain=false;f.after.plain=false;},
    f=>{f.s.box[3]=123;f.after.box=f.s.box.slice();},
    f=>{f.s.radius[0]='2px';f.after.radius=f.s.radius.slice();},
    f=>{f.s.border[0][0]='0px';f.after.border=structuredClone(f.s.border);},
    f=>{f.s.border[1][2]=white;f.after.border=structuredClone(f.s.border);},
    f=>{f.s.plasma=[0,255,255,255];f.after.plasma=f.s.plasma.slice();},
    f=>{f.s.paired=white;f.after.paired=white;},
    f=>{f.s.fill=[0,250,204,255];f.after.fill=f.s.fill.slice();},
    f=>{f.s.ink=f.s.fill;f.after.ink=f.s.ink;},
    f=>{f.s.ink=[0,0,0,204];f.after.ink=f.s.ink.slice();},
    f=>{f.s.transition='all';f.after.transition='all';},
    f=>{f.s.adjust='auto';f.after.adjust='auto';},
    f=>{f.s.pending=true;f.after.pending=true;},
    f=>{f.after.label='Old';},
    f=>{f.s.pseudos[0]='"fake"';f.after.pseudos=f.s.pseudos.slice();},
    f=>{f.s.ancestors[0][0]='.6';f.after.ancestors=structuredClone(f.s.ancestors);},
    f=>{f.rows[0].left=line;},
    f=>{for(const row of f.rows)row.pixels=Array(10).fill(f.s.fill);},
    f=>{f.rows[0].pixels[0]=[0,0,0,204];},
    f=>{f.rows.pop();},
    f=>{f.rows[0].pixels.pop();f.rows[0].pixels.pop();f.rows[0].pixels.pop();},
  ];
  for(const [index,mutate] of mutations.entries()){
    const f=receipt({width:320,forced:true,reduced:true});mutate(f);assert.throws(()=>verify(f),'adverse native PNG receipt '+index);
  }
  const unrelated=receipt();unrelated.rows[0].pixels[0]=[255,0,255,255];
  assert.throws(()=>verify(unrelated),/unrelated physical glyph/);
  const collision=receipt();collision.s.ink=collision.s.fill;collision.after.ink=collision.s.ink;
  assert.throws(()=>verify(collision),/exact authored\/system/);
});
