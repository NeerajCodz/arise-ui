import assert from 'node:assert/strict';
import test from 'node:test';
import {assertTerminalAvatarFallbackPaint} from '../terminal-avatar-fallback-browser.mjs';
const black=[5,8,6,255],green=[51,255,102,255],fill=[10,33,16,255],white=[255,255,255,255],ink=[0,0,0,255],radius=['0px','0px','0px','0px'];
const fixture=(width=320,forced=false,reduced=false)=>{
  const base=forced?white:black,face=forced?white:fill,fg=forced?ink:green;
  const state={same:true,rootTag:'SPAN',fallbackTag:'SPAN',rootRef:'SPAN',fallbackRef:'SPAN',plain:true,text:'CN',visible:true,hit:true,portrait:true,
    rootRole:null,fallbackRole:null,rootTab:null,fallbackTab:null,imageCount:0,viewport:[width,900],dpr:1,effects:'false',variant:'default',forced,reduced,pending:false,page:width,
    rootBox:[48.5,380.25,88.5,420.25],fallbackBox:[49.5,381.25,87.5,419.25],backBox:[40.5,372.25,96.5,428.25],
    rootRadius:[...radius],fallbackRadius:[...radius],rootClip:'none',fallbackClip:'none',rootBgImage:'none',fallbackBgImage:'none',
    rootPs:['none','none'],fallbackPs:['none','none'],ancestors:[['1','none','normal','visible','none']],
    font:'ui-monospace, monospace',fontSize:'12px',shadow:'none',stroke:'0px',system:[white,ink],backRole:black,phosphor:green,back:base,ink:fg,textFill:fg,
    expectedFill:face,actualFill:face,border:Array.from({length:4},()=>['1px','solid',fg])};
  const pixels={back:Array(4).fill(base),corners:Array(4).fill(face),rows:Array.from({length:6},()=>({left:face,right:face,pixels:[face,fg,fg,face,fg,face]}))};
  const expected={width,forced,reduced};return {state,pixels,expected};
};
const prove=f=>assertTerminalAvatarFallbackPaint(f.state,f.pixels,f.expected,structuredClone(f.state));
test('Terminal Avatar native stock square accepts real qualified ordinary and reduced/forced role samples',()=>{
  for(const [w,f,r] of [[1440,false,false],[320,false,false],[320,false,true],[320,true,false]]){
    const x=fixture(w,f,r);assert.ok(prove(x).legible>=5);
  }
});
test('Terminal Avatar receipt rejects substituted native hosts, caller/radius, contour and wrong real scoped paint',()=>{
  for(const mutate of [
    s=>{s.same=false;},s=>{s.fallbackTag='DIV';},s=>{s.rootRef='DIV';},s=>{s.fallbackRef='DIV';},s=>{s.plain=false;},s=>{s.text='ZZ';},
    s=>{s.hit=false;},s=>{s.portrait=false;},s=>{s.imageCount=1;},s=>{s.fallbackRole='button';},s=>{s.rootTab='0';},
    s=>{s.rootBox[2]+=1;},s=>{s.fallbackBox[0]+=1;},s=>{s.backBox[0]+=1;},s=>{s.rootRadius[0]='1px';},s=>{s.fallbackRadius=['999px','999px','999px','999px'];},
    s=>{s.fallbackClip='polygon(...)';},s=>{s.effects='true';},s=>{s.rootPs[1]='""';},s=>{s.ancestors[0][1]='blur(2px)';},
    s=>{s.fontSize='10px';},s=>{s.pending=true;},s=>{s.border[0][2]=white;},s=>{s.actualFill=black;},s=>{s.ink=white;},
  ]){
    const x=fixture();mutate(x.state);assert.throws(()=>prove(x));
  }
  const drift=fixture();const after=structuredClone(drift.state);after.same=false;
  assert.throws(()=>assertTerminalAvatarFallbackPaint(drift.state,drift.pixels,drift.expected,after),/same held/);
});
test('Terminal Avatar original PNG rejects circular unfilled corner, unrelated background/ink, fake glyph and wrong forced role',()=>{
  for(const mutate of [
    p=>{p.corners[0]=black;},p=>{p.back[1]=fill;},p=>{p.corners[3]=white;},p=>{p.rows[0].left=black;},
    p=>{p.rows[0].pixels[1]=white;},p=>{p.rows.forEach(r=>r.pixels=r.pixels.map(()=>fill));},p=>{p.rows[0].pixels[2]=[0,0,0,0];},
  ]){
    const x=fixture();mutate(x.pixels);assert.throws(()=>prove(x));
  }
  const fake=fixture();const wrong=[30,50,25,255];fake.state.expectedFill=wrong;fake.state.actualFill=wrong;fake.pixels.corners=Array(4).fill(wrong);fake.pixels.rows.forEach(r=>{r.left=wrong;r.right=wrong;r.pixels=r.pixels.map(p=>p===fill?wrong:p);});assert.throws(()=>prove(fake),/10% translucent source-over/);
  const forced=fixture(320,true);forced.state.ink=green;assert.throws(()=>prove(forced),/actual authored CRT or native system/);
});
