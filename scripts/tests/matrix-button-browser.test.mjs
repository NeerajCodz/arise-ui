import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { assertMatrixButtonPaint, assertMatrixLatticePixels, rememberMatrixNativeButton, withMatrixCleanup } from '../matrix-button-browser.mjs';

const expected={width:320,forced:false,reduced:false,enabled:false,focused:true,hover:false};
const ring=[148,163,184,255],fill=[30,41,59,255],ink=[226,232,240,255];
const normal={tag:'BUTTON',type:'button',owned:false,disabled:false,lattice:true,sweep:false,nativeDecorations:0,dpr:1,
  forced:false,reduced:false,focused:true,hover:false,box:[44,150,144,186],viewport:[320,900],width:320,hit:true,
  radius:['0px','0px','0px','0px'],clip:'none',fill,ink,system:[[255,255,255,255],[0,0,0,255]],
  border:Array.from({length:4},()=>['1px','solid',ring]),glyph:'linear-gradient(to right, green, transparent), linear-gradient(to bottom, green, transparent)',
  gridSize:'10px 10px, 10px 10px',pseudo:['none','none','auto','none','0s','1'],animations:[]};

test('Matrix stock browser contract rejects a missing edge, clipped row, wrong host, or motion while off',()=>{
  assert.doesNotThrow(()=>assertMatrixButtonPaint(normal,expected));
  for(const bad of [
    {...normal,border:normal.border.slice(0,3)},
    {...normal,border:normal.border.map(()=>['1px','solid',[71,85,105,255]])},
    {...normal,box:[-1,0,20,10]},
    {...normal,tag:'SPAN'},
    {...normal,clip:'polygon(0 0, 1px 1px)'},
    {...normal,animations:['arise-matrix-button-sweep']},
    {...normal,glyph:'none'},
  ])assert.throws(()=>assertMatrixButtonPaint(bad,expected));
});

test('Matrix browser contract keeps real one-shot motion distinct from forced and reduced paint',()=>{
  const active={...normal,hover:true,sweep:true,pseudo:['""','linear-gradient(90deg, transparent, red)','none','arise-matrix-button-sweep','0.5s','1'],animations:['arise-matrix-button-sweep']};
  const activeExpected={...expected,enabled:true,hover:true};
  assert.doesNotThrow(()=>assertMatrixButtonPaint(active,activeExpected));
  assert.throws(()=>assertMatrixButtonPaint({...active,reduced:true},{...activeExpected,reduced:true}));
  assert.throws(()=>assertMatrixButtonPaint({...active,pseudo:[...active.pseudo.slice(0,5),'infinite']},activeExpected));
  const forced={...normal,forced:true,reduced:true,fill:normal.system[1],ink:normal.system[0],glyph:'none',
    border:Array.from({length:4},()=>['1px','solid',normal.system[0]])};
  assert.doesNotThrow(()=>assertMatrixButtonPaint(forced,{...expected,forced:true,reduced:true}));
  assert.throws(()=>assertMatrixButtonPaint({...forced,glyph:normal.glyph},{...expected,forced:true,reduced:true}));
});

test('physical Matrix lattice requires both cell axes over a quiet backing',()=>{
  const quiet=[30,41,59],line=[28,55,61];
  const rows={quiet,vertical:[quiet,line,quiet],horizontal:[quiet,line,quiet]};
  assert.doesNotThrow(()=>assertMatrixLatticePixels(rows));
  assert.throws(()=>assertMatrixLatticePixels({...rows,horizontal:[quiet,quiet,quiet]}));
  assert.throws(()=>assertMatrixLatticePixels({...rows,quiet:[100,200,100]}));
  const unrelated=[40,255,120];
  assert.throws(()=>assertMatrixLatticePixels({...rows,vertical:[unrelated,quiet,quiet]}));
});

test('Matrix sweep keeps the live native host without serializing a DOM node through CDP',async()=>{
  const host={tagName:'BUTTON'};host.ownerDocument={activeElement:host};
  const selector='button[data-caller="native"]';
  const context={window:{},document:{querySelector(value){assert.equal(value,selector);return host;}}};
  const api={evaluate(expression){
    const result=runInNewContext(expression,context);
    // A Runtime.evaluate(returnByValue:true) result must not be a DOM node.
    assert.equal(result,undefined);
    return Promise.resolve(result);
  }};
  assert.throws(()=>JSON.stringify(host),/circular structure/);
  assert.equal(await rememberMatrixNativeButton(api,selector),undefined);
  assert.equal(context.window.__ariseMatrixNativeButton,host);
});

test('Matrix strict packed failure survives secondary cleanup and diagnostic failures',async()=>{
  const original=new Error('original strict native Matrix failure');
  const cleanup=new TypeError("Cannot read properties of null (reading 'getAttribute')");
  const events=[];
  await assert.rejects(withMatrixCleanup(async()=>{events.push('run');throw original;},
    async()=>{events.push('cleanup');throw cleanup;},
    async(phase,error)=>{events.push([phase,error]);throw new Error('diagnostic unavailable');}),
    error=>error===original);
  assert.deepEqual(events,['run',['primary',original],'cleanup',['cleanup',cleanup]]);
});

test('Matrix cleanup-only failure remains strict and successful cleanup has no diagnostics',async()=>{
  const cleanup=new Error('native Matrix cleanup failed');
  const events=[];
  await assert.rejects(withMatrixCleanup(async()=>{events.push('run');return 'ok';},
    async()=>{events.push('cleanup');throw cleanup;},async(phase,error)=>events.push([phase,error])),
    error=>error===cleanup);
  assert.deepEqual(events,['run','cleanup',['cleanup',cleanup]]);
  events.length=0;
  assert.equal(await withMatrixCleanup(async()=>{events.push('run');return 'ok';},
    async()=>{events.push('cleanup');},async()=>events.push('diagnostic')),'ok');
  assert.deepEqual(events,['run','cleanup']);
});

test('Matrix strict primary failure with healthy cleanup still rejects exact original',async()=>{
  const original=new Error('native Matrix original');
  const events=[];
  await assert.rejects(withMatrixCleanup(async()=>{events.push('run');throw original;},
    async()=>{events.push('cleanup');},async(phase,error)=>events.push([phase,error])),
    error=>error===original);
  assert.deepEqual(events,['run',['primary',original],'cleanup']);
});

test('Matrix native Slot submit captures form data and trust during the event, before its deferred state updater',()=>{
  const source=readFileSync(new URL('../fixtures/sdk-consumer/main.tsx.template',import.meta.url),'utf8');
  const handler=source.match(/<form id="matrix-button-form"[^\n]*\n\s*onSubmit=\{(event=>\{[^\n]+\})\}>/);
  assert.ok(handler,'actual Matrix native form handler');
  const queued=[],reads=[];
  const form={value:'ready'};
  function FormData(target){
    assert.equal(target,form,'currentTarget must be read within the native submit event');
    const captured=target.value;reads.push(captured);
    return {get(name){assert.equal(name,'matrix-signal');return captured;}};
  }
  const submit=runInNewContext('('+handler[1]+')',{FormData,setSubmitted:action=>queued.push(action)});
  for(const [value,trusted] of [['ready',true],['other',false]]){
    form.value=value;
    const event={currentTarget:form,nativeEvent:{isTrusted:trusted},prevented:false,preventDefault(){this.prevented=true;}};
    submit(event);
    assert.equal(event.prevented,true);
    // React clears currentTarget after listener dispatch and can process a
    // queued state action later. No data or trust flag may depend on that event.
    event.currentTarget=null;
    event.nativeEvent={isTrusted:!trusted};
  }
  form.value='changed-after-events';
  let receipts=['previous:true'];
  for(const action of queued)receipts=Array.from(action(receipts));
  assert.deepEqual(receipts,['previous:true','ready:true','other:false']);
  assert.deepEqual(reads,['ready','other']);
});
