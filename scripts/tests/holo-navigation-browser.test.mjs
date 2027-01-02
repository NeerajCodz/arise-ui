import assert from 'node:assert/strict';
import test from 'node:test';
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
