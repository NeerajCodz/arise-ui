import assert from 'node:assert/strict';
import test from 'node:test';
import {outlineWitnesses} from '../outline-pixel-contract.mjs';
import {angularPaginationPoints,verifyAngularPaginationLayout,verifyAngularPaginationState,verifyAngularPaginationPaint,assertAngularPaginationTab} from '../angular-pagination-browser.mjs';

const black=[0,0,0,255],white=[255,255,255,255],dark=[28,28,34,255],cyan=[128,232,255,255],highlight=[5,0,72,204],link=[0,0,238,255];
const families=['angular-corner','default','pill'];
const over=(a,b)=>[...b.slice(0,3).map((n,i)=>Math.round((a[i]*a[3]+n*(255-a[3]))/255)),255];
function fixture({width=1440,variant='primary',reduced=false,forced=false}={}){
  const compact=width<480,left=compact?54.5:100,top=180,available=compact?[28,277]:[80,480],w=compact?Array(5).fill(36):[116,36,36,36,80];
  const roles=variant==='warning'?{dim:[217,119,6,255],accent:[234,179,8,255],edge:cyan,pair:black}:
    {dim:[8,145,178,255],accent:[6,182,212,255],edge:cyan,pair:black};
  const system={Canvas:white,CanvasText:black,Highlight:highlight,LinkText:link},quiet=forced?white:dark;
  let x=left;
  const rows=w.map((size,i)=>{
    const box=[x,top,x+size,top+36],corner=i===0||i===4?6:8,cx=x+size/2;
    const outer='polygon('+corner+'px 0px, calc(100% - '+corner+'px) 0px, 100% '+corner+'px, 100% calc(100% - '+corner+'px), calc(100% - '+corner+'px) 100%, '+corner+'px 100%, 0px calc(100% - '+corner+'px), 0px '+corner+'px, '+corner+'px 0px)';
    x+=size+4;
    return {tag:'A',href:'#',label:i===0?'Go to previous page':i===4?'Go to next page':null,current:i===2?'page':null,
      text:['Previous','1','2','3','Next'][i],tab:0,box,glyph:[cx-5,top+7,cx+5,top+29],
      labelBox:i===0||i===4?(compact?[cx,top,cx+1,top+1]:[cx-15,top+8,cx+15,top+28]):null,
      labelStyle:i===0||i===4?{position:compact?'absolute':'static',overflow:Array(2).fill(compact?'hidden':'visible'),
        clipPath:compact?'inset(50%)':'none',whitespace:'nowrap',display:'block',visibility:'visible'}:null,
      iconBox:i===0||i===4?[cx-8,top+10,cx+8,top+26]:null,iconHit:i===0||i===4?true:null,
      padding:i===0?(compact?[10,10]:[10,16]):i===4?(compact?[10,10]:[16,10]):[0,0],font:['Orbitron',i===0||i===4?'14px':'16px','700','.7px'],
      active:i===3,focus:i===3,hit:true,hover:false,bg:i===2?(forced?white:roles.dim):[0,0,0,0],ink:forced?link:i===2?roles.pair:cyan,
      ring:forced?(i===3?highlight:black):i===2?roles.accent:i===3?roles.edge:[0,0,0,0],clip:outer,
      ringClip:'polygon(evenodd, '+outer.slice(8,-1)+', 8px 2px, 2px 8px, 8px 2px)',pointer:'none',content:'""',cut:Array(4).fill(corner),
      stroke:i===3?3:2,adjust:['auto',forced?'none':'auto'],transition:reduced?'none':'color, background-color',
      pending:false,opacity:'1',visualType:null,uiType:null};
  });
  const s={same:true,path:'/ui/pagination',native:['NAV','navigation','pagination','UL',Array(5).fill('LI')],peers:families,archive:true,
    variant,effects:'false',backdrop:{box:[available[0]-16,120,available[1]+16,280],background:forced?white:dark,image:forced?'none':'linear-gradient(red, transparent)',filter:'none',opacity:'1',adjust:'auto',blend:'normal'},quietLayers:[{background:[0,0,0,0],image:'none',filter:'none',opacity:'1',adjust:'auto',blend:'normal'}],width,height:900,dpr:1,page:width,client:width,forced,reduced,clipBox:[available[0]-16,120,available[1]+16,280],
    available,root:[available[0],top,available[1],top+36],list:[left,top,x-4,top+36],rootScroll:available[1]-available[0],
    rootClient:available[1]-available[0],listWidth:x-left-4,gap:4,roles,system,rows,events:[['keydown','Tab',true,2],['focusin',null,true,3]]};
  const settings={width,variant,reduced,forced,families},points=angularPaginationPoints(s),p={};
  for(const [name,i] of [['current',2],['focus',3]]){
    const row=rows[i],[l,t,r,b]=row.box,probes=outlineWitnesses({left:l,top:t,width:r-l,height:b-t},row.cut,row.stroke).filter(q=>!q.thickness);
    probes.forEach((q,n)=>{p[name+'-'+n]=points[name+'-'+n].map(()=>q.painted?over(row.ring,quiet):q.label.endsWith('interior')&&name==='current'?row.bg:quiet);});
  }
  const [gx,gy]=points.glyph[0];p.glyph=points.glyph.map(([x,y])=>x>=gx+1&&x<gx+4&&y>=gy+1&&y<gy+3?rows[2].ink:rows[2].bg);
  return {s,p,settings,points};
}
test('Angular Pagination native 36px endpoints, independent current anchor and focus, original clip/role and physical glyph',()=>{
  for(const f of [fixture(),fixture({width:320,variant:'warning',reduced:true}),fixture({width:320,variant:'warning',reduced:true,forced:true})]){
    verifyAngularPaginationLayout(f.s,f.settings);verifyAngularPaginationState(f.s,f.settings);
    const result=verifyAngularPaginationPaint(f.s,f.p,structuredClone(f.s),f.settings);
    assert.equal(result.glyph,6);assert.ok(result.glyphMin>=4.5&&result.currentEdge>=3&&result.focus>=3);
    const before=structuredClone(f.s);before.events=[];before.rows[2].active=true;before.rows[3].active=false;before.rows[2].focus=true;before.rows[3].focus=false;
    assertAngularPaginationTab(before,f.s);
  }
});
test('Angular Pagination original layout and independently focused current semantics reject fabricated or clipped native receipts',()=>{
  const f=fixture(),mutations=[
    s=>{s.same=false;},s=>{s.peers=[];},s=>{s.archive=false;},s=>{s.rows[0].box[3]--;},s=>{s.rows[0].padding=[0,0];},
    s=>{s.list[2]=s.available[1]+5;},s=>{s.rootScroll+=10;},s=>{s.rows[4].hit=false;},s=>{s.rows[2].current=null;},
    s=>{s.rows[1].href='/other';},s=>{s.rows[2].cut=[0,0,0,0];},s=>{s.rows[3].ringClip='none';},s=>{s.rows[2].pointer='auto';},
    s=>{s.rows[2].focus=true;s.rows[3].focus=false;},s=>{s.rows[3].active=false;},s=>{s.rows[2].ink=s.rows[2].bg;},s=>{s.rows[3].stroke=2;},
    s=>{s.rows[3].ring=s.roles.accent;},s=>{s.rows[2].pending=true;}
  ];
  for(const change of mutations){const bad=structuredClone(f.s);change(bad);assert.throws(()=>verifyAngularPaginationState(bad,f.settings),{code:'ERR_ASSERTION'});}
  const before=structuredClone(f.s);before.events=[];before.rows[2].active=true;before.rows[3].active=false;before.rows[2].focus=true;before.rows[3].focus=false;
  for(const change of [s=>{s.events[0][2]=false;},s=>{s.events[0][3]=1;},s=>{s.events[1][3]=2;},s=>{s.rows[2].current=null;}]){
    const bad=structuredClone(f.s);change(bad);assert.throws(()=>assertAngularPaginationTab(before,bad),{code:'ERR_ASSERTION'});
  }
});
test('Angular Pagination original unchanged PNG rejects missing diagonal, flooded face, false glyph and wrong forced focus role',()=>{
  for(const f of [fixture(),fixture({width:320,variant:'warning',reduced:true,forced:true})]){
    const [l,t,r,b]=f.s.rows[2].box,probes=outlineWitnesses({left:l,top:t,width:r-l,height:b-t},f.s.rows[2].cut,2).filter(q=>!q.thickness);
    const diagonal='current-'+probes.findIndex(q=>q.painted&&q.label.startsWith('diagonal')),
      interior='current-'+probes.findIndex(q=>q.label.endsWith('interior'));
    const quiet=f.s.forced?white:dark;
    for(const change of [
      p=>{p[diagonal]=p[diagonal].map(()=>quiet);},
      p=>{p[interior]=p[interior].map(()=>f.s.rows[2].ring);},
      p=>{p.glyph=p.glyph.map(()=>f.s.rows[2].bg);},
      p=>{p.glyph[0]=[255,0,255,255];},
      p=>{p.glyph=p.glyph.map((_,i)=>i===0?f.s.rows[2].ink:f.s.rows[2].bg);},
      p=>{p[diagonal][0]=[0,0,0,0];},
    ]){const bad=structuredClone(f.p);change(bad);assert.throws(()=>verifyAngularPaginationPaint(f.s,bad,structuredClone(f.s),f.settings),{code:'ERR_ASSERTION'});}
    const after=structuredClone(f.s);after.rows[3].focus=false;
    assert.throws(()=>verifyAngularPaginationPaint(f.s,f.p,after,f.settings),{code:'ERR_ASSERTION'});
    if(f.s.forced){const bad=structuredClone(f.s);bad.rows[3].ring=black;assert.throws(()=>verifyAngularPaginationState(bad,f.settings),{code:'ERR_ASSERTION'});}
  }
});

test('Angular forced quiet original exterior and focused interior require independently resolved Canvas, not a fabricated alternate gray backing',()=>{
  const f=fixture({width:320,variant:'warning',reduced:true,forced:true}),gray=[230,230,230,255];
  const wrong=structuredClone(f.p);
  for(const [name,index] of [['current',2],['focus',3]]){
    const row=f.s.rows[index],[l,t,r,b]=row.box,probes=outlineWitnesses({left:l,top:t,width:r-l,height:b-t},row.cut,row.stroke).filter(q=>!q.thickness);
    probes.forEach((q,i)=>{
      if(q.label.endsWith('exterior')||(name==='focus'&&q.label.endsWith('interior')))wrong[name+'-'+i]=wrong[name+'-'+i].map(()=>gray);
      else if(name==='focus'&&q.painted)wrong[name+'-'+i]=wrong[name+'-'+i].map(()=>over(row.ring,gray));
    });
  }
  // This alternate gray has sufficient contrast and the correct source-over
  // vector, but it is not the actual independently resolved white Canvas role.
  assert.throws(()=>verifyAngularPaginationPaint(f.s,wrong,structuredClone(f.s),f.settings),/actual forced quiet Canvas/);
  for(const mutate of [
    s=>{s.backdrop.background=gray;},s=>{s.backdrop.image='linear-gradient(red,blue)';},
    s=>{s.quietLayers[0].background=gray;},s=>{s.quietLayers[0].filter='brightness(90%)';},
    s=>{s.system.Canvas=[255,255,255,200];},s=>{s.rows[3].bg=gray;},
  ]){const s=structuredClone(f.s);mutate(s);assert.throws(()=>verifyAngularPaginationState(s,f.settings),{code:'ERR_ASSERTION'});}
});

test('Angular compact native endpoints prove actual 196px fit, retained label clipping and visible 16px icons without relaxing original layout',()=>{
  const narrow=fixture({width:320,variant:'warning',reduced:true}),desktop=fixture();
  verifyAngularPaginationLayout(narrow.s,narrow.settings);verifyAngularPaginationLayout(desktop.s,desktop.settings);
  for(const change of [
    s=>{s.rows[0].box[2]++;},s=>{s.rows[4].padding=[16,10];},
    s=>{s.rows[0].labelStyle.position='static';},s=>{s.rows[0].labelStyle.clipPath='none';},s=>{s.rows[4].labelStyle.overflow=['visible','visible'];},
    s=>{s.rows[4].labelStyle.display='none';},s=>{s.rows[0].labelStyle.visibility='hidden';},s=>{s.rows[4].labelBox[2]+=15;},
    s=>{s.rows[0].label=null;},s=>{s.rows[4].text='';},s=>{s.rows[0].iconHit=false;},s=>{s.rows[4].iconBox[2]++;},
    s=>{s.list[2]+=5;},s=>{s.listWidth+=5;},s=>{s.rootScroll+=10;},s=>{s.rows[0].hit=false;}
  ]){const bad=structuredClone(narrow.s);change(bad);assert.throws(()=>verifyAngularPaginationLayout(bad,narrow.settings),{code:'ERR_ASSERTION'});}
  const badDesktop=structuredClone(desktop.s);badDesktop.rows[0].labelStyle.position='absolute';badDesktop.rows[0].labelStyle.clipPath='inset(50%)';
  assert.throws(()=>verifyAngularPaginationLayout(badDesktop,desktop.settings),/original desktop endpoint label/);
});
