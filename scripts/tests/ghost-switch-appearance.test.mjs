import assert from 'node:assert/strict';
import test from 'node:test';
import { ghostSwitchPoints, verifyGhostSwitchPaint, verifyGhostActivation } from '../ghost-switch-browser.mjs';

const background=[28,28,34,255],white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204];
const over=(source,back)=>[...back.slice(0,3).map((n,i)=>Math.round((source[i]*source[3]+n*(255-source[3]))/255)),255];

function fixture({checked=false,width=1440,variant='default',focused=true,reduced=false,forced=false,fractional=false}={}){
  const inverse=variant==='inverse',state=checked?'checked':'unchecked',system={Canvas:white,ButtonFace:white,ButtonText:black,Highlight:highlight};
  const roles=inverse?{surface:[248,250,252,255],quiet:[248,250,252,128],reveal:[255,255,255,13],text:[15,23,42,255],revealInk:[250,250,250,255],edge:[110,128,152,255]}:
    {surface:[30,41,59,255],quiet:[30,41,59,128],reveal:[255,255,255,13],text:[226,232,240,255],revealInk:[250,250,250,255],edge:[148,163,184,255]};
  const track=forced?white:checked?roles.reveal:roles.quiet,ink=forced?black:checked&&inverse?roles.revealInk:roles.text;
  const edge=forced?black:roles.edge,focusInk=forced?highlight:roles.edge,back=forced?white:background;
  const l=40+(fractional?.25:0),t=100+(fractional?.59375:0);
  const s={same:true,native:['BUTTON','button','switch','BUTTON',0,'auto',false,'SPAN'],form:[true,true,true,checked,'ghost-signal','enabled','true'],
    data:checked?[['ghost-signal','enabled']]:[],checked:String(checked),state:[state,state],variant,explicitType:inverse?'button':'omitted',
    palette:[inverse?'inverse':'gallery','SELECT','Ghost switch palette',true,['gallery','inverse']],effects:false,width,height:900,dpr:1,page:width,
    box:[l,t,l+44,t+24],thumbBox:[l+(checked?22:2),t+2,l+(checked?42:22),t+22],hit:true,focus:focused,direction:'ltr',
    border:Array.from({length:4},()=>['2px','solid',edge]),radius:Array(8).fill(9999),outline:focused?['solid','2px','2px']:['none','0px','0px'],focusInk,
    track,ink,roles,system,forced,reduced,transition:forced||reduced?['none','none']:['background-color, border-color','transform, translate'],
    duration:forced||reduced?['0s','0s']:['0.15s','0.15s'],pending:false,adjust:forced?'none':'auto',shadow:['none','none'],events:[]};
  const group=ghostSwitchPoints(s),fill=(key,value)=>group[key].map(()=>[...value]);
  const p={thumb:fill('thumb',ink),track:fill('track',over(track,back)),trackBacking:fill('trackBacking',back),edges:fill('edges',edge),outside:fill('outside',back),
    focus:fill('focus',focused?over(focusInk,back):back),gap:fill('gap',back),corners:fill('corners',back),cornerBacking:fill('cornerBacking',back)};
  return {s,p,settings:{checked,width,variant,reduced,forced,focused}};
}

test('Ghost original capsule oracle requires actual native identity, translucent face, independent rim/focus and both media endpoints',()=>{
  for(const settings of [{focused:false},{},{checked:true},{checked:true,variant:'inverse'},{checked:true,width:320,variant:'inverse',reduced:true,fractional:true},
    {width:320,variant:'inverse',reduced:true},{width:320,variant:'inverse',reduced:true,forced:true},{width:320,checked:true,variant:'inverse',reduced:true,forced:true}]){
    const {s,p,settings:args}=fixture(settings),evidence=verifyGhostSwitchPaint(s,p,structuredClone(s),args);
    assert.ok(evidence.thumbContrast>=3&&evidence.edgeContrast>=3);
    if(args.focused)assert.ok(evidence.focusContrast>=3);else assert.equal(evidence.focusContrast,null);
    if(args.forced)assert.ok(Math.abs(evidence.focusContrast-11.31)<.001);
  }
  const {s,p,settings}=fixture({checked:true,variant:'inverse'});
  for(const mutate of [
    x=>{x.same=false;},x=>{x.native[0]='SPAN';},x=>{x.native[1]='submit';},x=>{x.native[4]=-1;},x=>{x.form[2]=false;},x=>{x.form[3]=false;},x=>{x.data=[];},
    x=>{x.explicitType='omitted';},x=>{x.palette[0]='gallery';},x=>{x.effects=true;},x=>{x.pending=true;},x=>{x.radius[0]=0;},x=>{x.border[0][0]='1px';},
    x=>{x.ink=[15,23,42,255];},x=>{x.track=[248,250,252,255];},x=>{x.outline=['none','2px','2px'];},x=>{x.thumbBox[0]-=20;},x=>{x.transition[0]='all';x.duration[0]='0.4s';},
  ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>verifyGhostSwitchPaint(bad,p,structuredClone(bad),settings),{code:'ERR_ASSERTION'});}
  const late=structuredClone(s);late.same=false;assert.throws(()=>verifyGhostSwitchPaint(s,p,late,settings),/identical full native/);
  for(const mutate of [
    x=>{x.thumb[0]=x.track[0];},x=>{x.track[0]=white;},x=>{x.trackBacking[0]=white;},x=>{x.edges[0]=x.outside[0];},x=>{x.outside[1]=x.edges[1];},
    x=>{x.focus[2]=x.gap[2];},x=>{x.gap[3]=x.focus[3];},x=>{x.edges.pop();},x=>{x.focus[0][3]=200;},
  ]){const bad=structuredClone(p);mutate(bad);assert.throws(()=>verifyGhostSwitchPaint(s,bad,structuredClone(s),settings),{code:'ERR_ASSERTION'});}
  const rest=fixture({focused:false}),corner=structuredClone(rest.p);corner.corners[2]=rest.s.roles.edge;
  assert.throws(()=>verifyGhostSwitchPaint(rest.s,corner,structuredClone(rest.s),rest.settings),/corner quiet/);
  const system=fixture({width:320,checked:true,variant:'inverse',reduced:true,forced:true}),uncomposited=structuredClone(system.p);
  uncomposited.focus[0]=[5,0,72,255];assert.throws(()=>verifyGhostSwitchPaint(system.s,uncomposited,structuredClone(system.s),system.settings),/outline role/);
  const wrong=structuredClone(system.s);wrong.adjust='auto';assert.throws(()=>verifyGhostSwitchPaint(wrong,system.p,structuredClone(wrong),system.settings),/independent system thumb/);
});

test('Ghost trusted native Space and exact functional finite thumb transition cannot be replaced by fabricated activity',()=>{
  const before=fixture().s,after=fixture({checked:true}).s;
  after.events=[['keydown','Space',true,0],['click',null,true,0],['transitionrun','translate',true,0],['transitionstart','translate',true,0],['transitionend','translate',true,.15]];
  verifyGhostActivation(before,after,false);
  const staticAfter={...after,events:after.events.slice(0,2)};verifyGhostActivation(before,staticAfter,true);
  for(const mutate of [
    x=>{x.events[0][2]=false;},x=>{x.events[1][3]=1;},x=>{x.events[4][3]=.3;},x=>{x.events[3][1]='opacity';},x=>{x.events.splice(3,1);},x=>{x.checked='false';},
  ]){const bad=structuredClone(after);mutate(bad);assert.throws(()=>verifyGhostActivation(before,bad,false),{code:'ERR_ASSERTION'});}
  assert.throws(()=>verifyGhostActivation(before,after,true),/immediately static/);
});
