import assert from 'node:assert/strict';
import test from 'node:test';
import { honeyActionWitnesses, assertHoneyActionSamples, waitForHoneyFocusedAction } from '../honey-dropdown-focus-browser.mjs';

const box={left:12,top:12,width:232,height:32};
const full={a:[255,208,64],b:[58,60,55],coverage:255}, clear={a:[58,60,55],b:[58,60,55],coverage:0};

function imitation(probes) {
  return probes.map(probe=>probe.thickness?[clear,clear,clear,full,full,clear,clear,clear]:
    Array.from({length:3},()=>probe.painted?full:clear));
}

test('Honey action proof samples the actual five-edge asymmetric bevel, not a substituted 45-degree cut',()=>{
  for (const [w,h] of [[232,32],[264,32],[216,28]]) {
    const probes=honeyActionWitnesses({...box,width:w,height:h});
    const bevel=probes.filter(p=>p.label==='bevel edge 4');
    assert.ok(bevel.length>4);
    // Every on-stroke probe is exactly 1px inside the 2%-by-20% diagonal.
    for(const {at:[x,y]} of bevel){
      const a=.02*w,b=.2*h;
      assert.ok(Math.abs(((x-box.left)/a+(y-box.top)/b-1)/Math.hypot(1/a,1/b)-1)<1e-9);
    }
    assert.equal(probes.filter(p=>p.label.startsWith('join')).length,5);
    assert.equal(probes.filter(p=>p.thickness===2).length,4);
  }
});

test('Honey paint proof rejects a clipped native rectangle, missing straight stroke, flooded center and bad restoration',()=>{
  const probes=honeyActionWitnesses(box);
  const pass=imitation(probes);
  assert.doesNotThrow(()=>assertHoneyActionSamples(probes,pass,0,'positive control'));
  for(const [name,mutate,expected] of [
    ['clipped rectangular keyboard stroke', p=>p.label==='bevel edge 4'?clear:null,/bevel edge 4.*gap/],
    ['unpainted right edge',p=>p.label==='straight edge 1'?clear:null,/straight edge 1.*gap/],
    ['filled pseudo',p=>p.label==='bevel edge 4 interior'?full:null,/unexpected paint/],
  ]){
    const samples=pass.map((row,i)=>{const value=mutate(probes[i]);return value?row.map(()=>value):row;});
    assert.throws(()=>assertHoneyActionSamples(probes,samples,0,name),expected);
  }
  assert.throws(()=>assertHoneyActionSamples(probes,pass,6,'drift'),/restored native paint drift/);
  const under=pass.map((row,i)=>probes[i].thickness?[clear,clear,clear,full,clear,clear,clear,clear]:row);
  assert.throws(()=>assertHoneyActionSamples(probes,under,0,'one-pixel focus'),/expected 2px/);
});

test('initial Honey focus diagnostics retain the same strict native gate and only read layout after failure',async()=>{
  const error=new Error('Timed out: trusted native Honey Menu focused action');
  const good={same:true,focus:true,focusVisible:true,highlighted:true,hit:true,
    focusPaint:{fill:'rgb(42, 38, 30)',ink:'rgb(255, 208, 64)',transitions:[]}};
  const reports=[];
  let diagnostics=0;
  const poll=async(label,read,health)=>{
    assert.equal(label,'trusted native Honey Menu focused action');
    assert.equal(health,checkHealth);
    const row=await read();
    if(!row)throw error;
    return row;
  };
  const checkHealth=()=>{};
  const readFailure=()=>{diagnostics++;return {trigger:{expanded:'true'},item:{focus:true,hit:false}};};
  const assertState=(row,read=readFailure)=>waitForHoneyFocusedAction({
    poll,settle:()=>{},readEntry:()=>({expanded:true,linked:true,open:true,target:'first'}),
    enterMenu:()=>assert.fail('direct native first row should not send a navigation key'),
    readAction:()=>row,readFailure:read,health:checkHealth,report:message=>reports.push(message),
  });
  assert.deepEqual(await assertState(good),{row:good,entryTarget:'first'});
  assert.deepEqual([diagnostics,reports.length],[0,0]);
  for(const key of ['focus','focusVisible','highlighted','hit'])await assert.rejects(assertState({...good,[key]:false}),err=>err===error);
  assert.equal(diagnostics,4);
  assert.ok(reports.every(message=>message.startsWith('Honey initial native focus diagnostic: ')&&message.includes('"expanded":"true"')));
  await assert.rejects(assertState(null,()=>{throw new Error('trace failed');}),err=>err===error);
  assert.match(reports.at(-1),/diagnostic unavailable: Error: trace failed/);
});

test('verified native menu focus gets one row-navigation key, without bypassing the focused row gate',async()=>{
  const actualEntry={expanded:true,linked:true,open:true,target:'menu'};
  const failed={focus:false,focusVisible:false,highlighted:false,hit:true};
  const good={same:true,focus:true,focusVisible:true,highlighted:true,hit:true,
    focusPaint:{fill:'rgb(42, 38, 30)',ink:'rgb(255, 208, 64)',transitions:[]}};
  const route=[
    {...actualEntry,expanded:false},
    {...actualEntry,linked:false},
    {...actualEntry,open:false},
    {...actualEntry,target:null},
    actualEntry,
  ];
  let entered=0,reads=0;
  const state=await waitForHoneyFocusedAction({
    poll:async(label,read)=>{
      assert.equal(label,'trusted native Honey Menu focused action');
      const attempts=route.length+2;
      for(let i=0;i<attempts;i++){
        const row=await read();
        if(row)return row;
      }
      throw Error('no strictly focused row after verified native entry');
    },
    readEntry:()=>route.shift(),
    enterMenu:()=>{assert.equal(route.length,0);entered++;},
    settle:()=>{},
    readAction:()=>entered===1&&reads++>0?good:failed,
    readFailure:()=>null,
    report:()=>{},
  });
  assert.equal(entered,1);
  assert.equal(reads,3);
  assert.deepEqual(state,{row:good,entryTarget:'menu'});
});

test('Enter already on the linked first row requires no extra navigation key',async()=>{
  const good={same:true,focus:true,focusVisible:true,highlighted:true,hit:true,
    focusPaint:{fill:'rgb(42, 38, 30)',ink:'rgb(255, 208, 64)',transitions:[]}};
  const state=await waitForHoneyFocusedAction({
    poll:async(_label,read)=>await read(),
    settle:()=>{},
    readEntry:()=>({expanded:true,linked:true,open:true,target:'first'}),
    enterMenu:()=>assert.fail('ArrowDown from the first row would skip it'),
    readAction:()=>good,
    readFailure:()=>null,
  });
  assert.deepEqual(state,{row:good,entryTarget:'first'});
});

test('first Honey paint waits for two stable reads of the same real focused row',async()=>{
  const exited=new Error('stuck at a changing focus fill');
  const stable={same:true,focus:true,focusVisible:true,highlighted:true,hit:true,
    focusPaint:{fill:'rgba(255, 160, 40, 0.15)',ink:'rgb(255, 208, 64)',transitions:[]}};
  const prior={...stable.focusPaint,fill:'rgba(255, 160, 40, 0.05)'};
  const priorInk={...stable.focusPaint,ink:'rgb(245, 196, 62)'};
  const phases=[
    {...stable,same:false},
    {...stable,focusPaint:{...prior,transitions:['background-color']}},
    {...stable,focusPaint:prior},stable,
    {...stable,focusPaint:priorInk},stable,
    stable,{...stable,focusPaint:{...stable.focusPaint,transitions:['color']}},
    stable,stable,
  ];
  let raf=0,keys=0,quietReads=0,polls=0;
  const result=await waitForHoneyFocusedAction({
    poll:async(label,observe)=>{
      assert.equal(label,'trusted native Honey Menu focused action');
      while(phases.length){
        polls++;
        const found=await observe();if(found)return found;
      }
      throw exited;
    },
    readEntry:()=>({expanded:true,linked:true,open:true,target:'menu'}),
    enterMenu:()=>{keys++;},
    readAction:()=>{quietReads++;return phases.shift();},
    settle:()=>{raf++;},
    readFailure:()=>null,
    report:()=>{},
  });
  assert.deepEqual(result,{row:stable,entryTarget:'menu'});
  assert.deepEqual([keys,quietReads,raf,polls],[1,10,4,6]);
});

test('first Honey paint cannot mask a host replacement during the settle frame',async()=>{
  const error=new Error('never captured same Honey row');
  const ready={same:true,focus:true,focusVisible:true,highlighted:true,hit:true,
    focusPaint:{fill:'rgb(0, 0, 0)',ink:'rgb(255, 255, 0)',transitions:[]}};
  const states=[ready,{...ready,same:false}];
  let settled=0;
  await assert.rejects(waitForHoneyFocusedAction({
    poll:async(_label,observe)=>{const row=await observe();if(!row)throw error;return row;},
    readEntry:()=>({expanded:true,linked:true,open:true,target:'first'}),
    enterMenu:()=>assert.fail('do not move already-focused row'),
    readAction:()=>states.shift(),
    settle:()=>{settled++;},
    readFailure:()=>null,
    report:()=>{},
  }),e=>e===error);
  assert.equal(settled,1);
});
