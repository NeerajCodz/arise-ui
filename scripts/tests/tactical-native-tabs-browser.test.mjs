import assert from 'node:assert/strict';
import test from 'node:test';
import { assertTacticalTabsPaint } from '../tactical-native-tabs-browser.mjs';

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
