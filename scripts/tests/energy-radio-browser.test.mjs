import assert from 'node:assert/strict';
import test from 'node:test';
import { assertEnergyNativeRadio, assertEnergyForcedRadioPaint, energyRadioProbes } from '../energy-radio-browser.mjs';
import * as energyRadio from '../energy-radio-browser.mjs';

const canvas=[255,255,255,255],ink=[0,0,0,255],highlight=[5,0,72,204],focus=[55,51,109,255],blue=[0,170,255,255],clear=[0,0,0,0];
const expected=(width=320,selected='option1',forced=true)=>({width,selected,forced,reduced:width===320});
function fixture(settings=expected(),fractional=false){
  const {width,selected,forced,reduced}=settings;
  const rows=['option1','locked','option2'].map((value,i)=>{
    const checked=value===selected,disabled=i===1,l=30+(fractional?.5:0),t=200+i*28+(fractional?.375:0),box=[l,t,l+16,t+16];
    return {id:['r1-energy-shield','locked-energy-shield','r2-energy-shield'][i],tag:'BUTTON',type:'button',role:'radio',value,checked:String(checked),
      state:checked?'checked':'unchecked',disabled,ref:'BUTTON',linked:true,form:true,group:true,proxy:true,same:true,pending:false,
      tab:checked?0:-1,focus:checked,focusVisible:checked,hit:true,box,markTag:checked?'DIV':null,
      markBox:checked?[l+3,t+3,l+13,t+13]:null,markInk:checked?(forced?ink:blue):null,markAdjust:checked?(forced?'none':'auto'):null,
      border:Array(4).fill('1px'),radius:Array(4).fill('0px'),clip:'none',edges:Array(4).fill(forced?ink:blue),text:forced?ink:blue,background:clear,
      outline:checked&&forced?['solid','2px','2px']:['none','0px','0px'],focusInk:checked&&forced?highlight:blue,adjust:'auto',
      shadow:checked&&!forced?'0px 0px 0px 2px rgb(30, 41, 59), 0px 0px 0px 4px rgb(0, 170, 255)':'none',ringInk:checked?blue:null,ringOffset:checked?'2px':'0px'};
  });
  return {same:true,focused:true,width,height:900,dpr:1,client:width-15,page:width-15,forced,reduced,effects:false,
    group:'radiogroup',orientation:'vertical',required:'true',label:'energy-shield preview choices',form:[['energy-choice',selected]],
    valid:true,system:[canvas,ink,highlight,canvas],rows,keys:[]};
}
function proof(settings=expected(),fractional=false){
  const before=fixture(settings,fractional),requests=[before.rows[0],before.rows[2]].map(energyRadioProbes);
  const pixels=[before.rows[0],before.rows[2]].map((row,i)=>{
    const selected=row.value===settings.selected;
    return {rim:Array(4).fill(ink),outer:Array.from({length:24},(_,n)=>selected&&(n%6===2||n%6===3)?focus:canvas),
      face:Array(4).fill(canvas),mark:Array(requests[i].mark.length).fill(selected?ink:canvas)};
  });
  return {settings,before,after:structuredClone(before),requests,pixels:structuredClone(pixels)};
}
test('actual native Energy radio receipt preserves ordinary plasma geometry and exact independent forced ink/focus at each width',()=>{
  for(const width of [1440,320])for(const selected of ['option1','option2']){
    const ordinary=expected(width,selected,false);assertEnergyNativeRadio(fixture(ordinary),ordinary);
    for(const fractional of [false,true]){
      const p=proof(expected(width,selected),fractional),r=assertEnergyForcedRadioPaint(p),chosen=r.find(row=>row.value===selected);
      assert.equal(chosen.rim,21);assert.equal(chosen.mark,21);assert.ok(chosen.focus>11);assert.equal(chosen.markPixels,fractional?81:100);
    }
  }
});
test('Energy native state rejects stale hosts, missing required proxy/label, invalid focus, and changed exact ordinary or forced roles',()=>{
  const mutations=[
    s=>{s.same=false;},s=>{s.rows[0].ref='SPAN';},s=>{s.rows[0].type='submit';},s=>{s.rows[0].proxy=false;},s=>{s.rows[0].linked=false;},
    s=>{s.rows[0].tab=-1;},s=>{s.rows[1].disabled=false;},s=>{s.rows[0].box[2]++;},s=>{s.rows[0].radius[0]='2px';},
    s=>{s.rows[0].markBox=null;},s=>{s.rows[2].markTag='DIV';},s=>{s.rows[0].markAdjust='auto';},s=>{s.rows[0].focusInk=ink;},
    s=>{s.rows[0].outline[2]='0px';},s=>{s.rows[0].focusVisible=false;},s=>{s.rows[0].shadow='0 0 2px white';},
    s=>{s.form=[['energy-choice','locked']];},s=>{s.effects=true;},s=>{s.rows[0].edges[3]=highlight;},
  ];
  for(const mutate of mutations){const s=fixture();mutate(s);assert.throws(()=>assertEnergyNativeRadio(s,expected()),{code:'ERR_ASSERTION'});}
  const ordinary=fixture(expected(320,'option1',false));ordinary.rows[0].ringInk=ink;assert.throws(()=>assertEnergyNativeRadio(ordinary,expected(320,'option1',false)),/original ordinary/);
});
test('Energy original physical samples reject missing or shifted contour, partial mark, false unchecked mark, spill, or drift',()=>{
  for(const mutate of [
    p=>{p.after.rows[0].box[0]++;},p=>{p.requests[0].mark[0][0]++;},
    p=>{p.pixels[0].rim[0]=canvas;},p=>{p.pixels[0].outer[2]=canvas;},p=>{p.pixels[0].outer[1]=focus;},
    p=>{p.pixels[0].outer[4]=ink;},p=>{p.pixels[0].mark[0]=canvas;},p=>{p.pixels[0].mark.pop();},
    p=>{p.pixels[0].face[0]=ink;},p=>{p.pixels[1].mark[0]=ink;},p=>{p.pixels[1].outer[2]=focus;},
  ]){const p=proof();mutate(p);assert.throws(()=>assertEnergyForcedRadioPaint(p),{code:'ERR_ASSERTION'});}
  const weak=proof(),faint=[240,240,240,255];
  for(const s of [weak.before,weak.after]){s.system[1]=faint;for(const r of s.rows)if(!r.disabled){r.edges=Array(4).fill(faint);r.text=faint;if(r.markInk)r.markInk=faint;}}
  for(const p of weak.pixels)p.rim=Array(4).fill(faint);weak.pixels[0].mark=Array(weak.pixels[0].mark.length).fill(faint);
  assert.throws(()=>assertEnergyForcedRadioPaint(weak),/actual four native/);
});

test('Energy native cleanup attempts all restorations and cannot replace the primary strict error',async()=>{
  assert.equal(typeof energyRadio.restoreEnergyRadioObservation,'function','primary-preserving cleanup contract');
  const restoreEnergyRadioObservation=energyRadio.restoreEnergyRadioObservation;
  const primary=new Error('original native physical assertion'),cleanup=new Error('native stop failure'),calls=[];
  const actions=()=>({stop:async()=>{calls.push('stop');throw cleanup;},media:async()=>{calls.push('media');throw Error('media restoration failure');},viewport:async()=>{calls.push('viewport');}});
  async function observe(fail){let failed=false;try{if(fail)throw primary;}catch(error){failed=true;throw error;}
    finally{await restoreEnergyRadioObservation(actions(),failed,()=>{throw Error('logger failed');});}}
  await assert.rejects(observe(true),error=>error===primary);assert.deepEqual(calls.splice(0),['stop','media','viewport']);
  await assert.rejects(observe(false),error=>error===cleanup);assert.deepEqual(calls.splice(0),['stop','media','viewport']);
});
