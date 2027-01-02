import assert from 'node:assert/strict';
import test from 'node:test';
import { assertTacticalTabsPaint } from '../tactical-native-tabs-browser.mjs';
import * as glyphDiagnostics from '../tactical-native-tabs-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],actual=[55,51,109,255];
const forced={
  same:true,focused:true,selected:0,focusedTab:2,dpr:1,forced:true,focusOutline:['solid','2px','-3px','rgba(5, 0, 72, 0.8)'],
  selectedRail:['20px','2px','5px','1'],inactiveOpacity:'0',focusInk:highlight,railInk:black,railAdjust:'none',
  systemRoles:['rgba(5, 0, 72, 0.8)','rgb(0, 0, 0)'],systemInk:[highlight,black],
  rows:[{selected:true,focus:false,ink:black},{selected:false,focus:false,ink:black},{selected:false,focus:true,ink:black}],
};
const proof=()=>({before:structuredClone(forced),after:structuredClone(forced),focusPeer:[...white],focusStrip:[white,white,actual,actual,white].map(x=>[...x]),
  selectedPeer:[...white],selectedStrip:[white,white,black,black,white].map(x=>[...x]),inactivePeer:[...white],inactiveStrip:Array.from({length:5},()=>[...white])});
test('Tactical independent native selected HUD rail and forced alpha focus prove exact separate physical cells',()=>{
  const v=assertTacticalTabsPaint(proof());assert.equal(v.selected,21);assert.ok(v.focus>11);
  const p=proof(),cyan=[6,182,212,255];
  for(const s of [p.before,p.after]){s.forced=false;s.focusInk=s.railInk=black;s.rows[0].ink=s.rows[2].ink=black;}
  p.focusPeer=p.selectedPeer=p.inactivePeer=cyan;p.focusStrip=p.selectedStrip=[cyan,cyan,black,black,cyan];p.inactiveStrip=Array.from({length:5},()=>cyan);
  const ordinary=assertTacticalTabsPaint(p);assert.ok(ordinary.focus>8.6&&ordinary.selected>8.6);
});
test('Tactical native physical receipt rejects selection conflation, wrong alpha/role/width, shifted and leaked rails, stale host and low contrast',()=>{
  const mutants=[
    p=>{p.before.selected=p.after.selected=2},
    p=>{p.before.rows[0].selected=p.after.rows[0].selected=false},
    p=>{p.before.rows[2].focus=p.after.rows[2].focus=false},
    p=>{p.after.same=false},
    p=>{p.before.focusOutline[2]=p.after.focusOutline[2]='-1px'},
    p=>{p.before.selectedRail[0]=p.after.selectedRail[0]='10px'},
    p=>{p.before.inactiveOpacity=p.after.inactiveOpacity='1'},
    p=>{p.before.railInk=p.after.railInk=highlight},
    p=>{p.before.railAdjust=p.after.railAdjust='auto'},
    p=>{p.before.focusInk=p.after.focusInk=black},
    p=>{p.focusStrip[2]=white},
    p=>{p.focusStrip[2]=white;p.focusStrip[1]=actual},
    p=>{p.selectedStrip[4]=black},
    p=>{p.selectedStrip[2]=[8,8,8,255]},
    p=>{p.inactiveStrip[2]=black},
    p=>{p.focusStrip[0]=[254,254,254,255]},
    p=>{p.selectedPeer=[255,255,255,128]},
  ];
  for(const mutate of mutants){const p=proof();mutate(p);assert.throws(()=>assertTacticalTabsPaint(p),{code:'ERR_ASSERTION'});}
  const low=proof(),peer=[60,60,60,255],ink=[80,80,80,255];
  for(const s of [low.before,low.after]){s.forced=false;s.focusInk=s.railInk=ink;s.rows[0].ink=s.rows[2].ink=ink;}
  low.focusPeer=low.selectedPeer=low.inactivePeer=peer;low.focusStrip=low.selectedStrip=[peer,peer,ink,ink,peer];low.inactiveStrip=Array.from({length:5},()=>peer);
  assert.throws(()=>assertTacticalTabsPaint(low),/physical contour contrast/);
});


const panelRole=[226,232,240,255],panelPeer=[30,41,59,255];
const coverage=(a)=>panelRole.map((v,i)=>i===3?255:Math.round(panelPeer[i]+a*(v-panelPeer[i])));
function glyphInput(pixels){
  return {role:[...panelRole],peer:[...panelPeer],pixels:pixels.map(p=>[...p]),label:'selected linked panel',
    points:pixels.map((_,i)=>[100+i,60]),context:{width:1440,height:900,variant:'default',mode:'off',
      hostBox:[84,44,280,96],textBox:[100,60,178,78],peerPoint:[92,52],font:null}};
}
const glyphOracle=()=>{assert.equal(typeof glyphDiagnostics.assertTacticalGlyphWithDiagnostic,'function','same original glyph oracle must expose failure-only evidence');return glyphDiagnostics.assertTacticalGlyphWithDiagnostic;};
const originalGlyphFailure=/selected linked panel at least five actual contrast-bearing native label pixels/;
test('Tactical glyph failure records original bounds, role, backing and native coverage distribution without accepting two high-coverage cells',()=>{
  const foreign=coverage(.86);foreign[0]+=15;
  const input=glyphInput([panelPeer,panelRole,panelRole,coverage(.8),coverage(.55),foreign,[...panelRole.slice(0,3),254]]);
  const held=structuredClone(input),logs=[];
  assert.throws(()=>glyphOracle()(input,entry=>logs.push(entry)),e=>e.code==='ERR_ASSERTION'&&originalGlyphFailure.test(e.message)&&e.message.includes('"count":2'));
  assert.deepEqual(input,held,'diagnostic cannot mutate the original crop or native evidence');
  assert.equal(logs.length,1);
  assert.match(logs[0],/^Tactical native glyph diagnostic /);
  const d=JSON.parse(logs[0].slice('Tactical native glyph diagnostic '.length));
  assert.deepEqual([d.label,d.role,d.peer,d.context],[input.label,input.role,input.peer,input.context]);
  assert.equal(d.distribution.total,7);assert.equal(d.distribution.opaque,6);assert.equal(d.distribution.core,2);
  assert.deepEqual(d.distribution.alphaCounts,{'254':1,'255':6});
  assert.equal(d.rows.length,1);assert.equal(d.rows[0].y,60);assert.equal(d.rows[0].core,2);
  const near=d.nearRoleTop.find(x=>x.point[0]===103);
  assert.ok(near&&near.projection>.79&&near.projection<.81&&near.residual<=3&&near.contrast>=4.5&&!near.qualifiedProjection&&near.qualifiedResidual&&near.qualifiedContrast&&!near.core);
  const unrelated=d.contrastTop.find(x=>x.point[0]===105);
  assert.ok(unrelated&&unrelated.residual>3&&unrelated.contrast>=4.5&&!unrelated.qualifiedResidual&&!unrelated.core);
  assert.deepEqual(d.crop,{first:[100,60],last:[106,60],points:7});
});
test('Tactical glyph diagnostic preserves original projection, residual, contrast and high-coverage pixel floor, and succeeds silently',()=>{
  const prove=glyphOracle(),logs=[];
  assert.equal(prove(glyphInput(Array.from({length:5},()=>panelRole)),entry=>logs.push(entry)),5);
  assert.deepEqual(logs,[],'successful original glyph proof remains silent');
  const foreign=coverage(.9);foreign[0]+=16;
  for(const input of [
    glyphInput(Array.from({length:4},()=>panelRole)),
    glyphInput(Array.from({length:5},()=>coverage(.81))),
    glyphInput(Array.from({length:5},()=>foreign)),
    glyphInput(Array.from({length:5},()=>[...panelRole.slice(0,3),254])),
  ])assert.throws(()=>prove(input,()=>{}),originalGlyphFailure);
  const weak=glyphInput(Array.from({length:5},()=>[50,50,50,255]));weak.role=[50,50,50,255];weak.peer=[40,40,40,255];
  assert.throws(()=>prove(weak,()=>{}),/qualified native role/);
  const bad=glyphInput([panelRole,panelRole]);assert.throws(()=>prove(bad,()=>{throw Error('logging fault');}),originalGlyphFailure);
});
test('Tactical failure-only glyph observer rethrows the exact original error even when diagnostic logging itself fails',()=>{
  assert.equal(typeof glyphDiagnostics.rethrowTacticalGlyphDiagnostic,'function');
  const original=new Error('original physical glyph assertion identity'),input=glyphInput([panelRole,panelRole]);
  for(const logger of [()=>{},()=>{throw Error('diagnostic logger fault');}])
    assert.throws(()=>glyphDiagnostics.rethrowTacticalGlyphDiagnostic(original,input,logger),error=>error===original);
});

test('Tactical original selected panel font and ancestor paint diagnostic is bounded, passive and never identifies an actual loaded font face',()=>{
  assert.equal(typeof glyphDiagnostics.inspectTacticalPanelText,'function');
  const css={fontFamily:'Rajdhani, Inter, sans-serif',fontSize:'16px',fontWeight:'400',fontStyle:'normal',
    fontStretch:'100%',fontVariant:'normal',lineHeight:'24px',letterSpacing:'normal',fontSynthesis:'weight style small-caps',
    textRendering:'auto',fontKerning:'auto',opacity:'1',filter:'none',backdropFilter:'none',transform:'none',mixBlendMode:'normal'};
  let parent=null;const chain=[];
  for(let i=13;i>=0;i--){
    const node=Object.freeze({tagName:i?'DIV':'SECTION',parentElement:parent,textContent:i?'':'Panel one',
      computed:Object.freeze({...css,...(i===2?{opacity:'0.85',filter:'opacity(0.9)',backdropFilter:'blur(2px)',transform:'matrix(1, 0, 0, 1, 0, 0)'}:{})})});
    chain.unshift(node);parent=node;
  }
  const calls=[],checks=[];
  const view=Object.freeze({getComputedStyle:node=>{calls.push(node);return node.computed;},
    document:Object.freeze({fonts:Object.freeze({status:'loading',check:(query,text)=>{checks.push([query,text]);return false;}})})});
  const result=glyphDiagnostics.inspectTacticalPanelText(chain[0],view);
  assert.deepEqual(result.font,{family:css.fontFamily,size:'16px',weight:'400',style:'normal',stretch:'100%',variant:'normal',
    lineHeight:'24px',letterSpacing:'normal',fontSynthesis:css.fontSynthesis,textRendering:'auto',fontKerning:'auto'});
  assert.deepEqual(result.fontSet,{status:'loading',query:'normal 400 16px Rajdhani, Inter, sans-serif',check:false});
  assert.deepEqual(checks,[[result.fontSet.query,'Panel one']]);assert.deepEqual(calls,chain.slice(0,12));
  assert.equal(result.paint.length,12);assert.equal(result.truncated,true);
  assert.deepEqual(result.paint[2],{depth:2,tag:'DIV',opacity:'0.85',filter:'opacity(0.9)',backdropFilter:'blur(2px)',transform:'matrix(1, 0, 0, 1, 0, 0)',mixBlendMode:'normal'});
  const tail=glyphDiagnostics.inspectTacticalPanelText(chain.at(-1),view);
  assert.equal(tail.paint.length,1);assert.equal(tail.truncated,false);
  const unavailable=glyphDiagnostics.inspectTacticalPanelText(chain[0],{...view,document:{fonts:{status:'loaded',check:()=>{throw Error('unsupported query');}}}});
  assert.deepEqual(unavailable.fontSet,{status:'loaded',query:result.fontSet.query,check:null});
  assert.equal(glyphDiagnostics.inspectTacticalPanelText(null,view),null);
  assert.equal(glyphDiagnostics.inspectTacticalPanelText(chain[0],{...view,getComputedStyle:()=>{throw Error('diagnostic unavailable');}}),null);
  for(const observed of [result,unavailable,null]){
    const input=glyphInput([panelRole,panelRole]);input.context.font=observed?.font??null;
    input.context.panelTextBefore=result;input.context.panelTextAfter=observed;
    const before=structuredClone(input),logs=[];
    assert.throws(()=>glyphOracle()(input,entry=>logs.push(entry)),originalGlyphFailure);
    assert.deepEqual(input,before);assert.equal(logs.length,1);
    const d=JSON.parse(logs[0].slice('Tactical native glyph diagnostic '.length));
    assert.deepEqual(d.context,input.context);assert.equal(d.distribution.core,2);
  }
});
