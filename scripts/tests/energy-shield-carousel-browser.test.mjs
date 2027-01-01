import assert from 'node:assert/strict';
import test from 'node:test';
import {assertDefaultCarouselSample,compareEnergyShieldAfterOriginalFailure,energyShieldNarrowOriginal} from '../default-carousel-browser.mjs';
import {energyShieldRingProbes,assertEnergyShieldRingPixels,assertEnergyShieldPointedOutline,captureEnergyShieldFreshCycle,describeEnergyShieldFreshPair,describeEnergyShieldOuterClipExperiment} from '../energy-shield-carousel-shape.mjs';

const shape={width:32,height:32,ringAlpha:255,focusVisible:false,visualType:'default',utilities:[true,true,true,true,true],clipPath:'polygon(5% 25%, 50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)',ring:'polygon(evenodd, 5% 25%, 50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%, calc(5% + 1px) calc(25% + .5px), calc(5% + 1px) calc(75% - .5px), 50% calc(100% - 1px), calc(95% - 1px) calc(75% - .5px), calc(95% - 1px) calc(25% + .5px), 50% 1px, calc(5% + 1px) calc(25% + .5px))',ringWidth:'1px',filter:'none',ringPaint:'rgb(75, 112, 149)'};
const row={name:'normal',marker:'energy',connected:true,same:true,rootTag:'DIV',viewportTag:'DIV',trackTag:'DIV',rootRole:'region',rootDescription:'carousel',
  prevTag:'BUTTON',nextTag:'BUTTON',prevType:'button',nextType:'button',prevLabel:'Previous slide',nextLabel:'Next slide',
  width:240,height:110,x:-16-256,physical:1,prevDisabled:false,nextDisabled:false,viewportRef:'DIV',
  slides:[0,1,2].map(i=>({tag:'DIV',role:'group',description:'slide',visible:i===1?240:0})),
  api:{viewport:true,track:true,root:true,rootTag:'DIV',count:3,selected:1,duration:35,prev:true,next:true},
  clipPath:'none',corner:'16px',overflow:['hidden','hidden'],energyCallerTrack:true,energyEffects:'false',forced:false,
  energyThemedControls:[shape,shape]};
test('Energy Shield native oracle rejects lost shape, paint, effects, and moved caller ownership',()=>{
  assert.doesNotThrow(()=>assertDefaultCarouselSample(row,1,{packed:true,duration:35}));
  for(const change of [
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},{corner:'0px'},{overflow:['visible','hidden']},
    {energyCallerTrack:false},{energyThemedControls:[shape,{...shape,visualType:'outline'}]},
    {energyThemedControls:[shape,{...shape,utilities:[true,true,true,true,false]}]},
    {energyThemedControls:[shape,{...shape,clipPath:'polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0% 50%,25% 5%)'}]},
    {energyThemedControls:[shape,{...shape,ring:'none'}]},
    {energyThemedControls:[shape,{...shape,ringWidth:'0px'}]},
    {energyThemedControls:[shape,{...shape,ringAlpha:0,ringPaint:'rgba(0, 0, 0, 0)'}]},
    {energyThemedControls:[shape,{...shape,filter:'drop-shadow(rgb(0, 170, 255) 0px 0px 4px)'}]},
  ])assert.throws(()=>assertDefaultCarouselSample({...row,...change},1,{packed:true,duration:35}));
  const powered={...shape,filter:'drop-shadow(rgb(0, 170, 255) 0px 0px 4px)'};
  assert.doesNotThrow(()=>assertDefaultCarouselSample({...row,energyEffects:'true',energyThemedControls:[powered,powered]},1,{packed:true,duration:35}));
  assert.throws(()=>assertDefaultCarouselSample({...row,energyEffects:'true'},1,{packed:true,duration:35}));
  assert.throws(()=>assertDefaultCarouselSample({...row,energyEffects:'true',energyThemedControls:[{...powered,filter:'drop-shadow(rgb(0, 170, 255) 0px 0px 0px)'},powered]},1,{packed:true,duration:35}));
  const focused={...shape,focusVisible:true,ringWidth:'3px',ringPaint:'rgb(0, 120, 215)',systemPaint:'rgb(0, 120, 215)',
    ring:shape.ring.replaceAll(' + 1px',' + 3px').replaceAll(' - 1px',' - 3px').replaceAll(' + .5px',' + 1.5px').replaceAll(' - .5px',' - 1.5px').replace('50% 1px','50% 3px')};
  const rest={...shape,ringPaint:'rgb(0, 0, 0)',systemPaint:'rgb(0, 0, 0)'};
  const forced={...row,forced:true,energyThemedControls:[rest,focused]};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(forced,1,{packed:true,duration:35}));
  assert.throws(()=>assertDefaultCarouselSample({...forced,energyThemedControls:[rest,{...focused,ringPaint:'rgb(0, 0, 0)'}]},1,{packed:true,duration:35}));
});

test('Energy Shield natural six-edge pixels reject a missing side, flooded interior and failed restoration',()=>{
  for(const stroke of [1,3]){
    const probes=energyShieldRingProbes({left:32.25,top:20.5,width:32,height:36},stroke);
    assert.ok(probes.filter(p=>p.painted).length>35,'dense independent diagonal and straight edge probes');
    const backing=[25,30,40],ink=[80,180,255,255];
    const paint=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):backing));
    const quiet=probes.map(p=>p.points.map(()=>backing));
    assert.doesNotThrow(()=>assertEnergyShieldRingPixels(probes,paint,quiet,paint,ink));
    for(let edge=0;edge<6;edge++){
      const detached=paint.map((pixels,i)=>probes[i].edge===edge?quiet[i]:pixels);
      assert.throws(()=>assertEnergyShieldRingPixels(probes,detached,quiet,detached,ink),/gap/);
    }
    const flooded=paint.map((pixels,i)=>probes[i].painted?pixels:probes[i].points.map(()=>ink.slice(0,3)));
    assert.throws(()=>assertEnergyShieldRingPixels(probes,flooded,quiet,flooded,ink),/outside ring/);
    assert.throws(()=>assertEnergyShieldRingPixels(probes,paint,quiet,quiet,ink),/restores/);
  }
});

test('Energy Shield strictly decodes Chromium nested CSSOM sums and products without calc wrappers',()=>{
  for(const focusVisible of [false,true]){
    const stroke=focusVisible?3:1;
    const inset='clamp(0%, 5%, 25%)';
    // Observed Chromium serializes this exact bare sum as the third clamp arg.
    const width=`clamp(0px, ${stroke}px, 50% - ${inset})`;
    const left=`calc(${inset} + ${width})`;
    const right=`calc(100% - ${inset} - ${width})`;
    const upper=`calc(25% + 0.5 * ${width})`;
    const lower=`calc(75% - 0.5 * ${width})`;
    const tip=`calc(100% - ${width})`;
    const far=`calc(100% - ${inset})`;
    const outer=`${inset} 25%, 50% 0px, ${far} 25%, ${far} 75%, 50% 100%, ${inset} 75%, ${inset} 25%`;
    const inner=`${left} ${upper}, ${left} ${lower}, 50% ${tip}, ${right} ${lower}, ${right} ${upper}, 50% ${width}, ${left} ${upper}`;
    const control={...shape,width:34,height:38,focusVisible,ringWidth:stroke+'px',
      clipPath:`polygon(${outer})`,ring:`polygon(evenodd, ${outer}, ${inner})`};
    const sample=patch=>({...row,energyThemedControls:[control,{...control,...patch}]});
    assert.doesNotThrow(()=>assertDefaultCarouselSample(sample({}),1,{packed:true,duration:35}));
    // Both strings below have appeared in real headless Chromium CSSOM:
    // the unwrapped third clamp argument, and the explicit product group.
    const grouped=control.ring.replaceAll(`0.5 * ${width}`,`(0.5 * ${width})`);
    assert.doesNotThrow(()=>assertDefaultCarouselSample(sample({ring:grouped}),1,{packed:true,duration:35}));
    const equivalent=[
      grouped.replaceAll(`(0.5 * ${width})`,`((${width}) * (0.5))`),
      grouped.replaceAll(`(0.5 * ${width})`,`(max(0, min(+0.5, 1)) * ${width})`),
      grouped.replaceAll(`(0.5 * ${width})`,`((-0.5 * ${width}) * -1)`),
      grouped.replaceAll('0.5 *','(0.25 + 0.25) *'),
      grouped.replaceAll('50% - '+inset,'(50% - '+inset+')'),
    ];
    for(const ring of equivalent)
      assert.doesNotThrow(()=>assertDefaultCarouselSample(sample({ring}),1,{packed:true,duration:35}));
    const invalid=[
      grouped.replace('(0.5 *','(0.75 *'), // valid CSS with the wrong shoulder
      grouped.replace('(0.5 *','(0.5px *'), // two dimensional factors
      grouped.replace('(0.5 *','(0.5 /'),
      grouped.replace('(0.5 *','(0.5 +'), // dimensionless + length
      grouped.replace('(0.5 *','(0.5 * bogus('),
      grouped.replace('(0.5 *','(0.5 * () *'),
      grouped.replace('(0.5 *','0.5 *'), // missing first group opener
      grouped.replace('(0.5 *','(0.5 * )('),
      grouped.replace('(0.5 *','(0.5px)('), // adjacent terms without operator
      grouped.replace('25% + (0.5 *','25%+(0.5 *'), // invalid CSS binary plus spacing
      grouped.replace('50% - '+inset,'50% - max()'),
      grouped.replace('50% - '+inset,'50% - max(0px, )'),
    ];
    for(const ring of invalid)
      assert.throws(()=>assertDefaultCarouselSample(sample({ring}),1,{packed:true,duration:35}));
    for(const ring of [
      control.ring.replace('0.5 *','0.75 *'), // actual wrong shoulder, not a syntax error
      control.ring.replace('50% - clamp','50% / clamp'),
      control.ring.replace('50% - clamp(0%, 5%, 25%)','50% -'),
      control.ring.replace('50% - clamp(0%, 5%, 25%)','50% - bogus(0%, 5%, 25%)'),
      control.ring.replace('50% - clamp(0%, 5%, 25%)','50% - clamp(0%, , 5%, 25%)'),
      control.ring.replace('50% - clamp(0%, 5%, 25%)','50% - clamp(0%, 5%, 25%))'),
      control.ring.slice(0,-1),
    ])assert.throws(()=>assertDefaultCarouselSample(sample({ring}),1,{packed:true,duration:35}));
  }
});

test('Energy Shield emits a separate physical diagnostic without replacing the original strict error',async()=>{
  for(const kind of ['pass','restoration','gap','reporter-fault']){
    const selector='#energy-original',box={left:32.25,top:20.5,width:32,height:32},viewport=[kind==='restoration'?320:1440,900],ink=[80,180,255,255];
    const probes=energyShieldRingProbes(box,1),edge=probes.findIndex(p=>p.painted);
    const paint=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
    if(kind==='gap'||kind==='reporter-fault')paint[edge]=quiet[edge];
    const restored=paint.map((row,i)=>kind==='restoration'&&i===edge?quiet[edge]:row),captureRows=[paint,quiet,restored,restored];
    const state={box,viewport,dpr:1,ink,forced:false,focus:false,control:shape};
    let screenshots=0,hidden=false,cleanups=0,layoutReads=0;
    let options,recorded;
    const messages=[];
    const witness=energyShieldNarrowOriginal({selector,focused:false,settle:async()=>{},
      reportFailure:message=>{
        messages.push(message);
        if(kind==='reporter-fault')throw new Error('artificial closed diagnostic stream');
      },
      send:async(method,args)=>{
        if(method==='Input.dispatchMouseEvent')return {};
        assert.equal(method,'Page.captureScreenshot');
        assert.deepEqual(args,{format:'png',fromSurface:true,captureBeyondViewport:false});
        return {data:String(screenshots++)};
      },
      evaluate:async expression=>{
        if(expression.startsWith('(function frameSnapshot'))return hidden?{...state,ink:[0,0,0,0]}:state;
        if(expression.startsWith('(async function screenshotSamples'))return captureRows[Number(/\)\("(\d+)"/.exec(expression)[1])];
        if(expression.startsWith('(function energyShieldFailureLayout')){
          layoutReads++;
          options=JSON.parse(expression.slice(expression.lastIndexOf(')(')+2,-1).replace(/^"#energy-original",/,''));
          assert.equal(hidden,false,'same native paint is restored before collecting failure layout');
          return {hit:'BUTTON',clip:'hidden'};
        }
        if(expression.includes('document.head.append(style)')){hidden=true;return;}
        if(expression.includes('document.getElementById(marker)?.remove()')){hidden=false;cleanups++;return;}
        if(expression.includes('node.getAnimations()'))return;
        assert.fail('unexpected diagnostic evaluator call');
      }},error=>{assert.equal(hidden,false);assert.equal(cleanups,1);recorded=error;});
    if(kind==='pass')await witness;
    else {
      let strictError;
      try { assertEnergyShieldRingPixels(probes,paint,quiet,restored,ink); }
      catch(error) { strictError=error; }
      assert.ok(strictError,'fixture must hit the original strict oracle');
      await assert.rejects(witness,error=>{
        assert.equal(error.code,strictError.code);
        assert.equal(error.message,strictError.message,'reporting must not change or replace the assertion');
        if(kind==='restoration'){
          assert.equal(error.operator,'deepStrictEqual');
          assert.equal(error.message.split('\n',1)[0],'actual Energy Shield natural ring restores pixel-for-pixel');
          assert.ok(error.message.includes('\n'),'Node includes the real actual/expected diff');
          assert.equal(recorded,error,'the original exact 320 restoration error reaches fresh replay');
        }
        return true;
      });
    }
    if(kind!=='restoration')assert.equal(recorded,undefined,'non-restoration paths cannot request fresh replay');
    assert.equal(cleanups,1);
    assert.equal(screenshots,kind==='pass'?3:4);
    assert.equal(layoutReads,kind==='pass'?0:1);
    assert.equal(messages.length,kind==='pass'?0:1,'one separate report only on original strict failure');
    if(kind!=='pass'){
      assert.deepEqual(options,probes[edge].points);
      const prefix='Energy Shield physical failure witness: ';
      assert.ok(messages[0].startsWith(prefix));
      const diagnostic=JSON.parse(messages[0].slice(prefix.length));
      assert.deepEqual(diagnostic.layout,{hit:'BUTTON',clip:'hidden'});
      assert.deepEqual(diagnostic.probe,probes[edge]);
      assert.equal(diagnostic.unchangedRepeat,true);
      assert.ok(diagnostic.restorationEvidence,'failure-only restoration evidence');
      assert.equal(diagnostic.restorationEvidence.contour.initial.pass,kind==='restoration');
      assert.equal(diagnostic.restorationEvidence.contour.restored.pass,false);
      assert.equal(diagnostic.restorationEvidence.restoredRepeat.differing,0);
      if(kind==='restoration')assert.ok(diagnostic.restorationEvidence.drift.differing>0);
    }
  }
});


test('installed narrow Energy Shield same-ink control never replaces the initial strict capture',async()=>{
  for(const kind of ['stable','pre-hide-drift','same-ink-drift','same-ink-fault','narrow-pass','gallery-pass']){
    const narrow=kind!=='gallery-pass';
    const selector='#energy-diagnostic',box={left:16,top:431.9375,width:32,height:32},viewport=[narrow?320:1440,900];
    const ink=[14,112,167,255],probes=energyShieldRingProbes(box,1),edge=probes.findIndex(p=>p.painted);
    const quiet=probes.map(p=>p.points.map(()=>[21,29,41]));
    const a=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[21,29,41]));
    const pass=kind.endsWith('-pass'),post=a.map((row,i)=>!pass&&i===edge?row.map(()=>[15,110,165]):row);
    const beforeAgain=kind==='pre-hide-drift'?post:a;
    const noOp=kind==='same-ink-drift'?a:post;
    const samples=[];
    const state={box,viewport,dpr:1,ink,forced:false,focus:false,control:shape};
    const stableTiming={scroll:[0,13095],fill:'rgb(18, 24, 33)',ink:'color(srgb 0.0529412 0.43902 0.654118)',
      opacity:['1','1'],animations:[]};
    let hidden=false,noOpActive=false,screenshots=0,clears=0,sets=0,beforeCaptures=0,sawHidden=false;
    const messages=[];
    const witness=assertEnergyShieldPointedOutline({selector,focused:false,settle:async()=>{},
      diagnoseNarrowRestoration:narrow,reportFailure:line=>messages.push(line),
      send:async(method)=>{
        if(method==='Input.dispatchMouseEvent')return {};
        assert.equal(method,'Page.captureScreenshot');
        samples.push(hidden?quiet:noOpActive?noOp:sawHidden?post:beforeCaptures++?beforeAgain:a);
        if(hidden)sawHidden=true;
        return {data:String(screenshots++)};
      },
      evaluate:async expression=>{
        if(expression.startsWith('(function frameSnapshot'))return hidden?{...state,ink:[0,0,0,0]}:
          noOpActive&&kind==='same-ink-fault'?{...state,ink:[0,0,0,255]}:state;
        if(expression.startsWith('(async function screenshotSamples'))return samples[Number(/\)\("(\d+)"/.exec(expression)[1])];
        if(expression.startsWith('(function energyShieldPaintTiming'))return stableTiming;
        if(expression.startsWith('(function energyShieldFailureLayout'))return {hit:'BUTTON'};
        if(expression.startsWith('(function setEnergyShieldSameInkProbe')){
          assert.equal(hidden,false);assert.equal(noOpActive,false);noOpActive=true;sets++;return;
        }
        if(expression.startsWith('(function clearEnergyShieldSameInkProbe')){
          assert.equal(noOpActive,true);noOpActive=false;clears++;return;
        }
        if(expression.includes('document.head.append(style)')){hidden=true;return;}
        if(expression.includes('document.getElementById(marker)?.remove()')){hidden=false;return;}
        if(expression.includes('node.getAnimations()'))return;
        assert.fail('unexpected paint timing evaluator call');
      }});
    if(pass)await witness;
    else {
      let original;
      try { assertEnergyShieldRingPixels(probes,a,quiet,post,ink); }
      catch(e) { original=e; }
      assert.ok(original);
      await assert.rejects(witness,e=>{assert.equal(e.message,original.message);return e.code===original.code;});
      assert.equal(messages.length,1);
      const raster=JSON.parse(messages[0].slice('Energy Shield physical failure witness: '.length)).raster;
      assert.ok(raster,'320 installed restoration failure has bounded raster diagnostics');
      assert.equal(raster.beforeRepeat.unchangedFromA,kind!=='pre-hide-drift');
      assert.equal(raster.beforeRepeat.matchesRestored,kind==='pre-hide-drift');
      if(kind==='same-ink-fault')assert.match(raster.sameInk.unavailable,/must not alter/);
      else assert.deepEqual([raster.sameInk.unchangedDuring,raster.sameInk.unchangedAfter],[kind!=='same-ink-drift',true]);
    }
    assert.equal(sets,pass?0:1);assert.equal(clears,sets);
    assert.equal(hidden,false);assert.equal(noOpActive,false);
    assert.equal(screenshots,kind==='gallery-pass'?3:kind==='narrow-pass'?4:kind==='same-ink-fault'?5:7);
    if(pass)assert.equal(messages.length,0);
  }
});

test('Energy Shield visibility alternate cannot replace original strict narrow restoration',async()=>{
  for(const kind of ['exact','dirty-quiet','late-drift','baseline-drift','remounted','capture-error','strict-pass','wide-failure']){
    const selector='#actual-energy-previous',box={left:16,top:431.9375,width:32,height:32};
    const viewport=[kind==='wide-failure'?1440:320,900],ink=[80,180,255,255];
    const probes=energyShieldRingProbes(box,1),edge=probes.findIndex(p=>p.painted);
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
    const a=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const change=(image,rgb)=>image.map((row,i)=>i===edge?row.map(()=>rgb):row);
    const strictPass=kind==='strict-pass',post=strictPass?a:change(a,[79,178,254]);
    const alternateQuiet=kind==='dirty-quiet'?change(quiet,[26,31,41]):quiet;
    const altRestored=kind==='late-drift'?change(post,[77,176,251]):post;
    const frames=[],messages=[],actions=[],styles=new Map(),win={};
    const makeNode=()=>{
      const attrs=new Set();
      return {isConnected:true,attrs,hasAttribute:k=>attrs.has(k),setAttribute:k=>attrs.add(k),removeAttribute:k=>attrs.delete(k)};
    };
    const host=makeNode(),replacement=makeNode();
    let live=host,transparent=false,cycled=false,altQuietCaptured=false;
    const key='data-arise-energy-carousel-paint-probe-visibility';
    const doc={
      querySelector:s=>{assert.equal(s,selector);return live;},
      getElementById:id=>styles.get(id),
      createElement:tag=>{assert.equal(tag,'style');return {remove(){styles.delete(this.id);}};},
      head:{append(style){
        assert.equal(style.textContent,'['+key+']::before { visibility: hidden !important; }');
        styles.set(style.id,style);
        if(kind==='remounted'){host.isConnected=false;live=replacement;}
      }},
    };
    const getComputedStyle=(el,pseudo)=>{
      assert.equal(el,host);assert.equal(pseudo,'::before');
      return {visibility:styles.has(key)?'hidden':'visible'};
    };
    const state={box,viewport,dpr:1,ink,forced:false,focus:false,control:shape};
    const timing={scroll:[0,13210],fill:'rgb(30, 41, 59)',ink:'rgb(80, 180, 255)',opacity:['1','1'],animations:[]};
    const witness=assertEnergyShieldPointedOutline({selector,focused:false,settle:async()=>{},
      diagnoseVisibilityRestoration:true,reportFailure:line=>messages.push(line),
      send:async method=>{
        if(method==='Input.dispatchMouseEvent')return {};
        assert.equal(method,'Page.captureScreenshot');
        let samples;
        if(transparent){samples=quiet;cycled=true;}
        else if(styles.has(key)){
          altQuietCaptured=true;
          if(kind==='capture-error')throw Error('artificial alternate screenshot failure');
          samples=alternateQuiet;
        }
        else if(altQuietCaptured)samples=altRestored;
        else if(win[key]&&kind==='baseline-drift')samples=a;
        else samples=cycled?post:a;
        frames.push(samples);
        return {data:String(frames.length-1)};
      },
      evaluate:async expression=>{
        if(expression.startsWith('(function energyShieldVisibilityAction')){
          actions.push(/,"(start|inspect|hide|show|finish)"\)$/.exec(expression)[1]);
          return Function('window','document','getComputedStyle','return '+expression)(win,doc,getComputedStyle);
        }
        if(expression.startsWith('(function frameSnapshot'))return transparent?{...state,ink:[0,0,0,0]}:state;
        if(expression.startsWith('(async function screenshotSamples'))return frames[Number(/\)\("(\d+)"/.exec(expression)[1])];
        if(expression.startsWith('(function energyShieldFailureLayout'))return {hit:'BUTTON'};
        if(expression.startsWith('(function energyShieldPaintTiming'))return timing;
        if(expression.includes('document.head.append(style)')){transparent=true;return;}
        if(expression.includes('document.getElementById(marker)?.remove()')){transparent=false;return;}
        if(expression.includes('node.getAnimations()'))return;
        assert.fail('unexpected alternate visibility evaluator call');
      }});
    if(strictPass)await witness;
    else {
      let original;
      try {assertEnergyShieldRingPixels(probes,a,quiet,post,ink);}
      catch(e){original=e;}
      assert.ok(original);
      await assert.rejects(witness,e=>e.code===original.code&&e.message===original.message);
      assert.equal(messages.length,1);
      const report=JSON.parse(messages[0].slice('Energy Shield physical failure witness: '.length));
      const alt=report.visibilityAlternate;
      if(kind==='wide-failure')assert.equal(alt,undefined);
      else {
        assert.ok(alt,'strict 320 restoration failure has a visibility alternate report');
        assert.equal(actions[0],'start');
        assert.equal(actions.at(-1),'finish');
        if(kind==='baseline-drift')assert.match(alt.unavailable,/must equal the unmodified post-transparent repeat/);
        else if(kind==='remounted')assert.match(alt.unavailable,/native host changed/);
        else if(kind==='capture-error')assert.match(alt.unavailable,/artificial alternate screenshot failure/);
        else {
          assert.equal(alt.postTransparentBaseline,true);
          assert.equal(alt.quietMatchesTransparent,kind!=='dirty-quiet');
          assert.equal(alt.exactRestore,kind!=='late-drift');
          if(kind==='late-drift')assert.match(alt.oracleError,/restores pixel-for-pixel/);
          else assert.equal(alt.oracleError,null);
        }
      }
    }
    assert.deepEqual([...styles],[]);
    assert.equal(transparent,false);
    assert.equal(host.attrs.size,0);
    assert.equal(replacement.attrs.size,0);
    assert.deepEqual(Object.keys(win),[]);
    if(strictPass||kind==='wide-failure'){
      assert.deepEqual(actions,[]);
      assert.equal(frames.length,strictPass?3:4);
    }
    if(['exact','dirty-quiet','late-drift'].includes(kind))assert.equal(frames.length,7);
  }
});

test('fresh-only Energy Shield cycle pins native document, holder, geometry and first paint',async()=>{
  for(const kind of ['fresh-visible','fresh-transparent-drift','same-document','host-changed','dirty-timing','initial-drift','capture-error']){
    const method=kind==='fresh-transparent-drift'?'transparent':'visibility',origin=kind==='same-document'?10:20;
    const selector='#native-energy-previous',viewport=[320,900],box={left:16,top:431.9375,width:32,height:32},ink=[80,180,255,255];
    const probes=energyShieldRingProbes(box,1),edge=probes.findIndex(p=>p.painted);
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
    const a=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const drift=a.map((row,i)=>i===edge?row.map(()=>[79,178,254]):row),past=[];
    const style=new Map(),win={},attrs=new Set();
    const live={isConnected:true,getAnimations:()=>[],hasAttribute:k=>attrs.has(k),setAttribute:k=>attrs.add(k),removeAttribute:k=>attrs.delete(k)};
    const replacement={isConnected:true};let target=live,masked=false,cycled=false,first=0;
    const marker='data-arise-energy-carousel-fresh-probe';
    const doc={querySelector:s=>{assert.equal(s,selector);return target;},getElementById:id=>style.get(id),
      createElement:()=>({remove(){style.delete(this.id);masked=false;}}),
      head:{append(el){
        assert.equal(el.textContent,'['+marker+']::before { '+(method==='transparent'?'background-color: transparent':'visibility: hidden')+' !important; }');
        style.set(el.id,el);masked=cycled=true;
        if(kind==='host-changed'){live.isConnected=false;target=replacement;}
      }}};
    const css=()=>({visibility:masked&&method==='visibility'?'hidden':'visible'});
    const state={box,viewport,dpr:1,ink,forced:false,focus:false,control:shape};
    const timing={scroll:[0,13210],fill:'rgb(30, 41, 59)',ink:'rgb(80, 180, 255)',opacity:['1','1'],animations:[]};
    const host={origin,preferences:[false,false],button:['BUTTON','button',null,'Previous',false,false,false,'previous','default','Previous']};
    const preconditionReports=[];
    const measurement=captureEnergyShieldFreshCycle({selector,focused:false,method,previousOrigin:10,settle:async()=>{},
      reportFailure:line=>preconditionReports.push(line),
      evaluate:async exp=>{
        if(exp.startsWith('(async function waitEnergyShieldFreshNativeAnimations'))
          return Function('document','return '+exp)(doc);
        if(exp.startsWith('(function energyShieldVisibilityAction'))
          return Function('window','document','getComputedStyle','return '+exp)(win,doc,css);
        if(exp.startsWith('(function frameSnapshot')){
          const fake=structuredClone(state);
          if(masked&&method==='transparent'){
            fake.ink=[0,0,0,0];fake.control.ringPaint='rgba(0, 0, 0, 0)';fake.control.ringAlpha=0;
          }
          return fake;
        }
        if(exp.startsWith('(function energyShieldFreshHost'))return structuredClone(host);
        if(exp.startsWith('(function energyShieldPaintTiming')){
          const fake=structuredClone(timing);
          if(masked&&method==='transparent')fake.ink='rgba(0, 0, 0, 0)';
          if(masked&&kind==='dirty-timing')fake.scroll=[0,13211];
          return fake;
        }
        if(exp.startsWith('(async function screenshotSamples'))return past[Number(/\)\("(\d+)"/.exec(exp)[1])];
        assert.fail('unexpected fresh-cycle evaluator call');
      },
      send:async(name,args)=>{
        if(name==='Input.dispatchMouseEvent')return {};
        assert.equal(name,'Page.captureScreenshot');assert.equal(args.captureBeyondViewport,false);
        if(masked&&kind==='capture-error')throw Error('fresh capture failed');
        past.push(masked?quiet:cycled&&kind==='fresh-transparent-drift'?drift:!cycled&&first++>0&&kind==='initial-drift'?drift:a);
        return {data:String(past.length-1)};
      }});
    if(kind.startsWith('fresh-')){
      const result=await measurement;
      assert.deepEqual(result.quiet,quiet);assert.deepEqual(result.natural,a);
      if(kind==='fresh-visible')assert.equal(result.oracleError,null);
      else assert.match(result.oracleError,/restores pixel-for-pixel/);
      assert.equal(past.length,4);
    }else await assert.rejects(measurement,{
      'same-document':/newly mounted document/,'host-changed':/native host changed/,'dirty-timing':/only the selected pseudo/,
      'initial-drift':/first paint is stable/,'capture-error':/fresh capture failed/,
    }[kind]);
    assert.deepEqual([...attrs],[]);
    assert.deepEqual([...style],[]);
    assert.deepEqual(Object.keys(win),[]);
    assert.deepEqual(preconditionReports,[],'successful and unrelated fresh paths do not report the narrow precondition');
  }
});

test('fresh Energy Shield narrow precondition reports actual and expected state without masking or replacing its strict failure',async()=>{
  const expected=[320,1,false,false,false,[false,false],false,'none'];
  const fields=['width','dpr','focus','focused','forced','preferences','runningOrPending','filter'];
  const prefix='Energy Shield fresh narrow precondition witness: ';
  const selector='#native-energy-previous';
  const cases=[
    {name:'all fields',actual:[321,2,true,true,true,[true,true],true,'drop-shadow(1px 1px rgb(0, 0, 0))'],
      animations:[['running',false,'background-color',null],['idle',true,'opacity','::before']],running:true,pending:true},
    {name:'running only',actual:[320,1,false,false,false,[false,false],true,'none'],
      animations:[['running',false,'background-color',null]],running:true,pending:false},
    {name:'pending only',actual:[320,1,false,false,false,[false,false],true,'none'],
      animations:[['paused',true,'opacity','::before']],running:false,pending:true},
    {name:'diagnostic stream fault',actual:[320,1,false,false,false,[false,false],true,'none'],
      animations:[['running',false,'background-color',null]],running:true,pending:false,reporterFault:true},
  ];
  for(const {name,actual,animations,running,pending,reporterFault} of cases){
    const [width,dpr,focus,focused,forced,preferences,,filter]=actual;
    const state={viewport:[width,900],dpr,focus,forced,control:{...shape,filter}};
    const host={origin:20,preferences},timing={animations};
    const messages=[],events=[];
    let strictError;
    try {assert.deepEqual(actual,expected,'same settled narrow ordinary native case');}
    catch(error){strictError=error;}
    assert.ok(strictError,name+' must exercise the original precondition');
    await assert.rejects(captureEnergyShieldFreshCycle({selector,focused,method:'transparent',previousOrigin:10,
      settle:async()=>{events.push('settle');},
      reportFailure:line=>{messages.push(line);if(reporterFault)throw new Error('artificial closed precondition diagnostic stream');},
      send:async method=>{assert.equal(method,'Input.dispatchMouseEvent');events.push('mouseMoved');},
      evaluate:async expression=>{
        if(expression.startsWith('(function frameSnapshot')){events.push('state');return state;}
        if(expression.startsWith('(async function waitEnergyShieldFreshNativeAnimations')){
          events.push('wait');return Function('document','return '+expression)({querySelector:()=>({getAnimations:()=>[]})});
        }
        if(expression.startsWith('(function energyShieldFreshHost')){events.push('host');return host;}
        if(expression.startsWith('(function energyShieldPaintTiming')){events.push('timing');return timing;}
        assert.fail('precondition failure must stop before the first mask or screenshot');
      }}),error=>{
        assert.equal(error.code,strictError.code);
        assert.equal(error.operator,strictError.operator);
        assert.equal(error.message,strictError.message,'diagnostics cannot alter the strict error');
        assert.deepEqual(error.actual,strictError.actual);
        assert.deepEqual(error.expected,strictError.expected);
        return true;
      });
    assert.deepEqual(events,['state','mouseMoved','wait','settle','state','host','timing'],name);
    assert.equal(messages.length,1,name);
    assert.ok(messages[0].startsWith(prefix));
    assert.deepEqual(JSON.parse(messages[0].slice(prefix.length)),
      {method:'transparent',selector,fields,actual,expected,running,pending,animations},name);
  }
});

test('fresh Energy Shield waits only for original finite native host animations before the unchanged settled guard',async()=>{
  const cases=[
    {selector:'#carousel-energy-motion-static-previous',finite:[['opacity',400,false]],remaining:[]},
    {selector:'[data-showcase-family="energy-shield"] [data-arise-energy-carousel-root] [data-arise-energy-carousel-nav="previous"]',
      finite:[['color',400,false],['translate',1000,true]],remaining:[]},
    {selector:'#native-energy-previous',finite:[['opacity',400,false]],
      remaining:[['long',1001,'running',false],['infinite',Infinity,'running',false],['pending',10,'paused',true]]},
    {selector:'#native-energy-previous',finite:[['opacity',400,false]],remaining:[],expired:true},
  ];
  for(const {selector,finite,remaining,expired} of cases){
    const state={viewport:[320,900],dpr:1,focus:false,forced:false,control:shape,
      box:{left:16,top:432,width:32,height:32},ink:[80,180,255,255]};
    const host={origin:20,preferences:[false,false]},events=[],reports=[],clean=Error('first fresh mask entry'),budget=Error('fresh replay budget elapsed');
    const deferred=finite.map(([property,endTime,cancel])=>{
      let finish,fail,playState='running';
      const promise=new Promise((resolve,reject)=>{finish=resolve;fail=reject;});
      return {transitionProperty:property,get playState(){return playState;},pending:false,
        effect:{getComputedTiming:()=>({endTime})},
        get finished(){events.push('finished:'+property);return promise;},
        complete(){events.push('complete:'+property);playState=cancel?'idle':'finished';
          if(cancel)fail(Error('native animation canceled'));else finish();}};
    });
    const excluded=remaining.map(([property,endTime,playState,pending])=>({transitionProperty:property,playState,pending,
      effect:{getComputedTiming:()=>({endTime})},get finished(){assert.fail('must not await excluded animation '+property);}}));
    const all=[...deferred,...excluded],nativeHost={getAnimations:(...args)=>{assert.deepEqual(args,[]);return all;}};
    const doc={querySelector:s=>{assert.equal(s,selector);return nativeHost;}};
    const timing=()=>({animations:all.filter(a=>a.playState==='running'||a.pending)
      .map(a=>[a.playState,a.pending,a.transitionProperty,null])});
    await assert.rejects(captureEnergyShieldFreshCycle({selector,focused:false,method:'transparent',previousOrigin:10,
      check:()=>{events.push('check');if(expired&&deferred.every(a=>a.playState!=='running'))throw budget;},
      reportFailure:line=>reports.push(line),
      settle:async()=>events.push('settle'),send:async name=>{assert.equal(name,'Input.dispatchMouseEvent');events.push('mouse');},
      evaluate:async expression=>{
        if(expression.startsWith('(function frameSnapshot')){events.push('snapshot');return state;}
        if(expression.startsWith('(async function waitEnergyShieldFreshNativeAnimations')){
          events.push('wait');const wait=Function('document','return '+expression)(doc);
          queueMicrotask(()=>deferred.forEach(a=>a.complete()));return wait;
        }
        if(expression.startsWith('(function energyShieldFreshHost'))return host;
        if(expression.startsWith('(function energyShieldPaintTiming')){events.push('timing');return timing();}
        if(expression.startsWith('(function energyShieldVisibilityAction')){events.push('mask');throw clean;}
        assert.fail('unexpected fresh cycle call');
      }}),expired?error=>error===budget:remaining.length?error=>{
        assert.match(error.message,/same settled narrow ordinary native case/);
        assert.deepEqual(error.actual,[320,1,false,false,false,[false,false],true,'none']);
        assert.deepEqual(error.expected,[320,1,false,false,false,[false,false],false,'none']);
        return true;
      }:error=>error===clean);
    const wait=events.indexOf('wait'),settled=events.indexOf('settle');
    assert.ok(wait>events.indexOf('mouse'),'await actual host animations after pointer move');
    assert.equal(events[wait-1],'check','fresh replay deadline checked before native wait');
    if(expired){
      assert.equal(events.at(-1),'check','fresh replay deadline checked again after native wait');
      assert.equal(settled,-1);assert.equal(events.includes('timing'),false);assert.equal(events.includes('mask'),false);
      assert.deepEqual(reports,[]);continue;
    }
    assert.ok(settled>wait,'native animation wait completes before settle');
    assert.equal(events[settled-1],'check','fresh replay deadline checked again after native wait');
    for(const [property] of finite){
      assert.ok(events.indexOf('finished:'+property)>wait&&events.indexOf('complete:'+property)<settled);
      assert.equal(events.filter(e=>e==='finished:'+property).length,1);
    }
    assert.ok(events.indexOf('timing')>settled);
    assert.equal(events.includes('mask'),remaining.length===0);
    if(remaining.length){
      assert.equal(reports.length,1);
      const report=JSON.parse(reports[0].slice(reports[0].indexOf('{')));
      assert.equal(report.running,true);assert.equal(report.pending,true);
      assert.deepEqual(report.animations,timing().animations);
    }else assert.deepEqual(reports,[]);
  }
});

test('fresh Energy Shield pair reports exact quiet coordinates only after native baseline equivalence',()=>{
  const natural=[[[38,56,79]],[[20,40,60]]],quiet=[[[20,30,40]],[[20,40,60]]];
  const probes=[{edge:0,painted:true,points:[[9,12]]},{edge:5,painted:false,points:[[10,9]]}];
  const t={method:'transparent',previousOrigin:1,host:{origin:2,button:['BUTTON','button']},start:{ink:[1,2,3,255]},timing:{scroll:[0,100]},
    probes,natural,quiet,restored:[[[37,56,79]],[[20,40,60]]],oracleError:'actual Energy Shield natural ring restores pixel-for-pixel'};
  const v={...t,method:'visibility',previousOrigin:2,host:{...t.host,origin:3},restored:natural,oracleError:null};
  const both=describeEnergyShieldFreshPair(t,v);
  assert.ok(both.compared&&both.quietMatches&&both.quietGuardMatches);
  assert.deepEqual([both.masks.transparent.exactRestore,both.masks.visibility.exactRestore],[false,true]);
  const different=describeEnergyShieldFreshPair(t,{...v,quiet:[[[19,30,40]],[[19,40,60]]]});
  assert.deepEqual([different.quietMatches,different.quietGuardMatches,different.differingQuiet,different.differingGuard,different.maxQuietDelta],
    [false,false,2,1,1]);
  assert.deepEqual(different.firstQuietDifferences[0],{point:[9,12],edge:0,guard:false,natural:[38,56,79],
    transparent:[20,30,40],visibility:[19,30,40],maxDelta:1});
  assert.deepEqual(different.firstGuardDifferences[0].point,[10,9]);
  assert.equal(describeEnergyShieldFreshPair(t,{...v,natural:v.quiet}).compared,false);
  assert.equal(describeEnergyShieldFreshPair(t,{...v,start:{ink:[1,2,4,255]}}).compared,false);
  assert.throws(()=>describeEnergyShieldFreshPair(t,{...v,host:{...v.host,origin:2}}),/distinct mounted documents/);
  assert.throws(()=>describeEnergyShieldFreshPair(t,{...v,previousOrigin:1}),/follows the completed transparent/);
});

test('fresh Energy Shield failure evidence distinguishes pixel drift, actual contour gaps and cross-document geometry',()=>{
  const probes=energyShieldRingProbes({left:16,top:431.9375,width:32,height:36},1);
  const ink=[80,180,255,255],quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
  const natural=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
  const copy=rows=>rows.map(row=>row.map(pixel=>pixel.slice()));
  const key=point=>point.join(',');
  const guard=new Set(probes.filter(p=>!p.painted).flatMap(p=>p.points.map(key)));
  const first=probes.find(p=>p.painted&&p.points.some(point=>!guard.has(key(point))));
  const point=first.points.find(point=>!guard.has(key(point)));
  assert.doesNotThrow(()=>assertEnergyShieldRingPixels(probes,natural,quiet,natural,ink));
  const changed=copy(natural);
  for(const [i,p] of probes.entries())for(const [j,at] of p.points.entries())
    if(key(at)===key(point))changed[i][j]=[79,179,254];
  assert.throws(()=>assertEnergyShieldRingPixels(probes,natural,quiet,changed,ink),/restores pixel-for-pixel/);
  const t={method:'transparent',previousOrigin:1,host:{origin:2,button:['BUTTON','button'],viewport:[320,900,1]},
    start:{ink,box:{left:16,top:431.9375}},timing:{scroll:[0,13426],animations:[]},probes,natural,quiet,restored:changed,
    oracleError:'actual Energy Shield natural ring restores pixel-for-pixel'};
  const v={...t,method:'visibility',previousOrigin:2,host:{...t.host,origin:3}};
  const both=describeEnergyShieldFreshPair(t,v);
  assert.ok(both.compared&&both.quietMatches&&both.quietGuardMatches);
  for(const method of ['transparent','visibility']){
    const mask=both.masks[method],e=mask.restorationEvidence;
    assert.ok(e,'fresh failure-only restoration evidence');
    assert.equal(mask.exactRestore,false);
    assert.equal(mask.oracleError,t.oracleError);
    assert.deepEqual(e.contour,{initial:{pass:true,error:null},restored:{pass:true,error:null}});
    assert.ok(e.drift.samples>=e.drift.uniquePoints);
    assert.deepEqual([e.drift.differing,e.drift.differingGuard,e.drift.maxDelta],[1,0,1]);
    assert.deepEqual(e.drift.firstDifferences[0].point,point);
    assert.equal(e.drift.firstDifferences[0].guard,false);
    assert.deepEqual(e.drift.firstDifferences[0].before,ink.slice(0,3));
    assert.deepEqual(e.drift.firstDifferences[0].after,[79,179,254]);
    assert.deepEqual(e.drift.firstDifferences[0].quiet,[25,30,40]);
    assert.deepEqual(e.drift.firstDifferences[0].delta,[-1,-1,-1]);
    assert.deepEqual(mask.settled.box,t.start.box);
    assert.deepEqual(mask.settled.timing,t.timing);
  }
  const missing=copy(natural),gap=probes.findIndex(p=>p.painted);
  missing[gap]=quiet[gap];
  const gapResult=describeEnergyShieldFreshPair(t,{...v,restored:missing}).masks.visibility.restorationEvidence;
  assert.equal(gapResult.contour.initial.pass,true);
  assert.equal(gapResult.contour.restored.pass,false);
  assert.match(gapResult.contour.restored.error,/natural perimeter gap/);
  const flooded=copy(natural),g=probes.findIndex(p=>!p.painted);
  flooded[g]=probes[g].points.map(()=>ink.slice(0,3));
  const floodResult=describeEnergyShieldFreshPair(t,{...v,restored:flooded}).masks.visibility.restorationEvidence;
  assert.equal(floodResult.contour.restored.pass,false);
  assert.match(floodResult.contour.restored.error,/unexpected paint outside ring/);
  assert.ok(floodResult.drift.differingGuard>0);
  const shifted=describeEnergyShieldFreshPair(t,{...v,start:{...v.start,box:{...v.start.box,top:432.0625}},
    timing:{...v.timing,scroll:[0,13427]}});
  assert.equal(shifted.compared,false);
  assert.equal(shifted.geometry,false);
  assert.equal(shifted.geometryDifferences.count,2);
  assert.deepEqual(shifted.geometryDifferences.firstDifferences,[
    {path:'start.box.top',transparent:431.9375,visibility:432.0625},
    {path:'timing.scroll.1',transparent:13426,visibility:13427},
  ]);
  assert.equal('naturalDifferences' in shifted,false,'do not compare coordinates on different geometry');
  const newNatural=describeEnergyShieldFreshPair(t,{...v,natural:changed});
  assert.equal(newNatural.geometry,true);
  assert.equal(newNatural.naturalMatches,false);
  assert.equal(newNatural.naturalDifferences.differing,1);
});

// Independently exercise the real scoped rule action, native host state, and
// original strict pixel oracle; this is test-only modeled paint, not Chrome.
const singleOuterRing='polygon(evenodd, 0px 0px, 100% 0px, 100% 100%, 0px 100%, 0px 0px, '+shape.ring.slice(shape.ring.indexOf('calc(5% + 1px)')) ;
test('single-outer Energy Shield treatment changes only the pseudo outer geometry, with matched insertion and cleanup',async()=>{
  for(const kind of ['control','treatment','wrong-inner','wrong-parent','wrong-hit','remounted','capture-error',
    'position-control','position-treatment','position-wrong-top','position-wrong-bounds','position-wrong-parent',
    'position-still-translated','position-nonstock']){
    const positionExperiment=kind.startsWith('position-'),mode=kind==='control'||kind==='position-control'?'control':'treatment';
    const selector='#native-energy-previous',box={left:16,top:positionExperiment?432.125:432,width:32,height:positionExperiment?36:32};
    const stock=positionExperiment?{...shape,height:36}:shape;
    const viewport=[320,900],ink=[80,180,255,255],probes=energyShieldRingProbes(box,1);
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
    const natural=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const edge=probes.findIndex(p=>p.painted),drift=natural.map((row,i)=>i===edge?row.map(()=>[79,179,254]):row);
    const marker='data-arise-energy-carousel-fresh-probe',outerMarker=marker+'-outer',styles=new Map(),win={},attrs=new Set(),frames=[],actions=[];
    const parent={tagName:'DIV',id:'native-energy-root',getBoundingClientRect:()=>({left:64,top:412.125,right:241,bottom:488.125})};
    const replacementParent={...parent};
    class NativeButton {
      tagName='BUTTON';type='button';name='';value='';disabled=false;tabIndex=0;form=null;labels=[];isConnected=true;
      classList={contains:token=>kind!=='position-nonstock'&&['top-1/2','-translate-y-1/2'].includes(token)};
      get offsetParent(){return kind==='position-wrong-parent'&&styles.has(outerMarker)?replacementParent:parent;}
      getAttribute(name){return name==='aria-label'?'Previous':null;}
      hasAttribute(key){return attrs.has(key);}setAttribute(key){attrs.add(key);}removeAttribute(key){attrs.delete(key);}
      getBoundingClientRect(){
        const delta=kind==='position-wrong-bounds'&&styles.has(outerMarker) ? .125 : 0;
        return {left:box.left,top:box.top+delta,right:box.left+box.width,bottom:box.top+box.height+delta};
      }
      getAnimations(){return [];}contains(node){return node===this;}
    }
    const button=new NativeButton(),replacement=new NativeButton();let current=button,cycled=false;
    const css=(el,pseudo)=>{
      assert.equal(el,current);
      if(pseudo==='::before')return {visibility:'visible',pointerEvents:'none'};
      assert.equal(positionExperiment,true);assert.equal(pseudo,undefined);
      const treated=styles.has(outerMarker)&&mode==='treatment';
      return {position:'absolute',top:treated?(kind==='position-wrong-top'?'20.125px':'20px'):'38px',
        translate:treated&&kind!=='position-still-translated'?'none':'0px -50%',transform:'none'};
    };
    const doc={querySelector:s=>{assert.equal(s,selector);return current;},getElementById:id=>styles.get(id),
      createElement:()=>({remove(){styles.delete(this.id);}}),
      elementFromPoint:(x,y)=>{
        if(kind==='wrong-hit'&&styles.has(outerMarker))return null;
        const rect=current.getBoundingClientRect();
        return x===(rect.left+rect.right)/2&&y===(rect.top+rect.bottom)/2?current:null;
      },
      head:{append(style){
        if(style.id===outerMarker){
          const outer=mode==='control'?'var(--_cyber-ring-outer)':'0 0, 100% 0, 100% 100%, 0 100%, 0 0';
          const positioning=positionExperiment?' ['+outerMarker+'] { top: '+(mode==='control'?'50%':'calc(50% - 18px)')+
            ' !important; translate: '+(mode==='control'?'0px -50%':'none')+' !important; }':'';
          assert.equal(style.textContent,'['+outerMarker+']::before { clip-path: polygon(evenodd, '+outer+', var(--_cyber-ring-inner)) !important; }'+positioning);
        }else{
          assert.equal(style.id,marker);assert.equal(style.textContent,'['+marker+']::before { background-color: transparent !important; }');
          cycled=true;
        }
        styles.set(style.id,style);
        if(kind==='remounted'&&style.id===outerMarker){button.isConnected=false;current=replacement;}
      }}};
    const baseState={box,viewport,dpr:1,ink,forced:false,focus:false,control:stock};
    const baseTiming={scroll:[0,13210],fill:'rgb(30, 41, 59)',ink:'rgb(80, 180, 255)',opacity:['1','1'],animations:[]};
    const host={origin:20,preferences:[false,false],button:['BUTTON','button',null,'Previous',false,false,false,'previous','default','Previous']};
    const result=captureEnergyShieldFreshCycle({selector,focused:false,method:'transparent',outerClip:mode,positionExperiment,previousOrigin:10,
      settle:async()=>{},reportFailure:()=>assert.fail('no precondition report expected'),
      evaluate:async exp=>{
        if(exp.startsWith('(async function waitEnergyShieldFreshNativeAnimations'))return Function('document','return '+exp)(doc);
        if(exp.startsWith('(function energyShieldOuterClipAction')){
          const ending=/(,"(start|inspect|finish)","(?:control|treatment)"(,true)?\))$/.exec(exp);
          assert.equal(!!ending[3],positionExperiment,'only opted-in installed diagnostic arms change position');
          const op=ending[2];actions.push('outer:'+op);
          return Function('window','document','getComputedStyle','HTMLButtonElement','return '+exp)(win,doc,css,NativeButton);
        }
        if(exp.startsWith('(function energyShieldVisibilityAction')){
          actions.push('mask:'+/,"(start|inspect|hide-transparent|show|finish)"\)$/.exec(exp)[1]);
          return Function('window','document','getComputedStyle','return '+exp)(win,doc,css);
        }
        if(exp.startsWith('(function frameSnapshot')){
          const state=structuredClone(baseState);
          if(styles.has(outerMarker)&&mode==='treatment'){
            state.control.ring=singleOuterRing;
            if(kind==='wrong-inner')state.control.ring=state.control.ring.replace('calc(5% + 1px)','calc(5% + 2px)');
            if(kind==='wrong-parent')state.control.clipPath='polygon(0 0,100% 0,100% 100%,0 100%)';
          }
          if(styles.has(marker)){state.ink=[0,0,0,0];state.control.ringPaint='rgba(0, 0, 0, 0)';state.control.ringAlpha=0;}
          return state;
        }
        if(exp.startsWith('(function energyShieldFreshHost'))return structuredClone(host);
        if(exp.startsWith('(function energyShieldPaintTiming')){
          const timing=structuredClone(baseTiming);if(styles.has(marker))timing.ink='rgba(0, 0, 0, 0)';return timing;
        }
        if(exp.startsWith('(async function screenshotSamples'))return frames[Number(/\)\("(\d+)"/.exec(exp)[1])];
        assert.fail('unexpected outer clip comparison evaluator action');
      },
      send:async(method,args)=>{
        if(method==='Input.dispatchMouseEvent')return {};
        assert.equal(method,'Page.captureScreenshot');assert.equal(args.captureBeyondViewport,false);
        assert.ok(styles.has(outerMarker),'one persistent treatment/control rule applied before any capture');
        if(kind==='capture-error'&&styles.has(marker))throw Error('actual masked capture failed');
        frames.push(styles.has(marker)?quiet:cycled&&mode==='control'?drift:natural);
        return {data:String(frames.length-1)};
      }});
    const success=['control','treatment','position-control','position-treatment'].includes(kind);
    if(success){
      const receipt=await result;
      assert.equal(receipt.outerClip.mode,mode);
      assert.equal(receipt.outerClip.originalRing,stock.ring);
      assert.deepEqual(receipt.outerClip.native.hit,[true,false,false,false,false]);
      assert.equal(receipt.start.control.clipPath,stock.clipPath);
      assert.equal(receipt.start.control.ring,mode==='control'?stock.ring:singleOuterRing);
      assert.equal(receipt.oracleError,mode==='control'?'actual Energy Shield natural ring restores pixel-for-pixel':null);
      assert.equal(frames.length,4);
      if(positionExperiment){
        const {before,after}=receipt.outerClip.position;
        assert.deepEqual(before.bounds,after.bounds);
        assert.deepEqual([before.top,before.translate,after.top,after.translate],
          ['38px','0px -50%',mode==='control'?'38px':'20px',mode==='control'?'0px -50%':'none']);
      }else assert.equal(receipt.outerClip.position,undefined);
    }else await assert.rejects(result,{
      'wrong-inner':/exact original resolved inner contour/,'wrong-parent':/only the outer pseudo clipping contour/,
      'wrong-hit':/native hit and input semantics/,'remounted':/native owner changed/,'capture-error':/actual masked capture failed/,
      'position-wrong-top':/actual used layout offset/,'position-wrong-bounds':/exact native bbox/,
      'position-wrong-parent':/native owner changed/,'position-still-translated':/only matched percent translation is removed/,
      'position-nonstock':/actual stock top-half percent translate/,
    }[kind]);
    assert.equal(actions[0],'outer:start');
    if(kind==='position-nonstock')assert.equal(actions.length,1,'reject unverified stock positioning before installing a rule');
    else assert.equal(actions.at(-1),'outer:finish');
    if(!success&&kind!=='capture-error')assert.equal(frames.length,0,'invalid intervention rejected before any paint');
    assert.deepEqual([...styles],[]);assert.deepEqual([...attrs],[]);assert.deepEqual(Object.keys(win),[]);
  }
});

test('single-outer causal verdict requires a reproducing matched control, exact native geometry/backing, and full strict treatment',()=>{
  const box={left:16,top:432,width:32,height:32},ink=[80,180,255,255],probes=energyShieldRingProbes(box,1);
  const quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
  const natural=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
  const edge=probes.findIndex(p=>p.painted),guard=probes.findIndex(p=>!p.painted);
  const drift=structuredClone(natural);drift[edge]=drift[edge].map(()=>[79,179,254]);
  const fail='actual Energy Shield natural ring restores pixel-for-pixel';
  const native={tag:'BUTTON',pseudoPointer:'none',hit:[true,false,false,false,false],role:null};
  const a={method:'transparent',previousOrigin:1,host:{origin:2,preferences:[false,false]},start:{box,ink,control:shape},
    timing:{scroll:[0,10],animations:[]},probes,natural,quiet,restored:drift,oracleError:fail,
    outerClip:{mode:'control',originalRing:shape.ring,native}};
  const {outerClip,...rest}=a;
  const v={...rest,method:'visibility',previousOrigin:2,host:{...a.host,origin:3}};
  const treated={...a,previousOrigin:3,host:{...a.host,origin:4},start:{...a.start,control:{...shape,ring:singleOuterRing}},
    restored:natural,oracleError:null,outerClip:{...a.outerClip,mode:'treatment'}};
  const supported=describeEnergyShieldOuterClipExperiment(a,v,treated);
  assert.deepEqual([supported.verdict,supported.geometry,supported.structure,supported.quiet,supported.reproduces,supported.originalReleaseAccepted],
    ['redundant-outer-clip-supported',true,true,true,true,false]);
  assert.equal(supported.treatment.exactRestore,true);
  assert.equal(describeEnergyShieldOuterClipExperiment(a,v,{...treated,restored:drift,oracleError:fail}).verdict,'redundant-outer-clip-not-necessary');
  const gap=structuredClone(natural);gap[edge]=quiet[edge];
  const flooded=structuredClone(natural);flooded[guard]=flooded[guard].map(()=>ink.slice(0,3));
  const dirty=structuredClone(quiet);dirty[guard]=dirty[guard].map(()=>[25,30,41]);
  const invalid=[
    [{...a,restored:natural,oracleError:null},v,treated],
    [a,{...v,restored:natural,oracleError:null},treated],
    [a,v,{...treated,start:{...treated.start,box:{...box,left:16.125}}}],
    [a,v,{...treated,quiet:dirty}],
    [a,v,{...treated,start:{...treated.start,control:shape}}],
    [a,v,{...treated,outerClip:{...treated.outerClip,native:{...native,role:'checkbox'}}}],
    [a,v,{...treated,restored:gap,oracleError:fail}],
    [a,v,{...treated,restored:flooded,oracleError:fail}],
    [a,v,{...treated,oracleError:fail}],
  ];
  for(const args of invalid){const verdict=describeEnergyShieldOuterClipExperiment(...args);
    assert.equal(verdict.verdict,'inconclusive');assert.equal(verdict.originalReleaseAccepted,false);}
  assert.throws(()=>describeEnergyShieldOuterClipExperiment(a,v,{...treated,host:{...treated.host,origin:3}}),/three distinct native documents/);
  assert.throws(()=>describeEnergyShieldOuterClipExperiment(a,v,{...treated,method:'visibility'}));
});

test('installed compound causal verdict requires exact used positioning and reports actual cross-arm quiet RGB drift',()=>{
  const box={left:16,top:432.125,width:32,height:36},ink=[80,180,255,255],probes=energyShieldRingProbes(box,1);
  const stock={...shape,height:36};
  const quiet=probes.map(p=>p.points.map(()=>[25,30,40])),natural=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
  const edge=probes.findIndex(p=>p.painted),guard=probes.findIndex(p=>!p.painted),drift=structuredClone(natural);
  drift[edge]=drift[edge].map(()=>[79,179,254]);
  const fail='actual Energy Shield natural ring restores pixel-for-pixel';
  const native={tag:'BUTTON',pseudoPointer:'none',hit:[true,false,false,false,false],role:null};
  const position={bounds:[16,432.125,48,468.125],parent:['DIV','native-energy-root',[64,412.125,241,488.125]],
    position:'absolute',top:'38px',translate:'0px -50%',transform:'none',stockUtilities:[true,true]};
  const a={method:'transparent',previousOrigin:1,host:{origin:2,preferences:[false,false]},start:{ink,box,control:stock},
    probes,natural,quiet,restored:drift,oracleError:fail,timing:{scroll:[0,10],animations:[]},
    outerClip:{mode:'control',originalRing:stock.ring,native,position:{before:position,after:position}}};
  const {outerClip,...rest}=a,v={...rest,method:'visibility',previousOrigin:2,host:{...a.host,origin:3}};
  const t={...a,previousOrigin:3,host:{...a.host,origin:4},start:{...a.start,control:{...stock,ring:singleOuterRing}},
    restored:natural,oracleError:null,outerClip:{...a.outerClip,mode:'treatment',
      position:{before:position,after:{...position,top:'20px',translate:'none'}}}};
  const result=describeEnergyShieldOuterClipExperiment(a,v,t,true);
  assert.equal(result.verdict,'combined-outer-and-stock-offset-supported');
  assert.equal(result.originalReleaseAccepted,false);
  assert.deepEqual(result.installedPosition.treatment.after.bounds,position.bounds);
  assert.equal(result.quietEvidence.differing,0);
  assert.equal(describeEnergyShieldOuterClipExperiment(a,v,{...t,restored:drift,oracleError:fail},true).verdict,
    'combined-outer-and-stock-offset-not-sufficient');
  const dirty=structuredClone(quiet);
  dirty[guard][0]=[24,30,43];dirty[edge][0]=[25,32,39];
  const mismatch=describeEnergyShieldOuterClipExperiment(a,v,{...t,quiet:dirty},true);
  assert.equal(mismatch.verdict,'inconclusive');assert.equal(mismatch.quiet,false);
  assert.equal(mismatch.quietEvidence.differing,2);assert.equal(mismatch.quietEvidence.differingGuard,1);
  assert.deepEqual(mismatch.quietEvidence.firstGuardDifferences[0].point,probes[guard].points[0]);
  assert.deepEqual([mismatch.quietEvidence.firstGuardDifferences[0].before,mismatch.quietEvidence.firstGuardDifferences[0].after,
    mismatch.quietEvidence.firstGuardDifferences[0].delta,mismatch.quietEvidence.maxGuardDelta],
    [[25,30,40],[24,30,43],[-1,0,3],3]);
  const changedEdge=mismatch.quietEvidence.firstDifferences.find(row=>!row.guard);
  assert.deepEqual([changedEdge.point,changedEdge.before,changedEdge.after,changedEdge.delta],
    [probes[edge].points[0],[25,30,40],[25,32,39],[0,2,-1]]);
  for(const mutate of [
    pair=>delete pair[0].outerClip.position,pair=>delete pair[1].outerClip.position,
    pair=>{delete pair[0].outerClip.position;delete pair[1].outerClip.position;},
    pair=>{pair[1].outerClip.position.after.top='20.125px';},
    pair=>{pair[1].outerClip.position.after.translate='0px -50%';},
    pair=>{pair[1].outerClip.position.after.bounds[1]+=.125;},
    pair=>{pair[1].outerClip.position.after.parent[2][1]+=.125;},
    pair=>{pair[1].outerClip.position.after.transform='matrix(1,0,0,1,0,0)';},
    pair=>{pair[1].outerClip.position.before.top='38.125px';},
  ]){
    const pair=[structuredClone(a),structuredClone(t)];mutate(pair);
    const invalid=describeEnergyShieldOuterClipExperiment(pair[0],v,pair[1],true);
    assert.equal(invalid.verdict,'inconclusive');assert.equal(invalid.originalReleaseAccepted,false);
  }
  const moved=describeEnergyShieldOuterClipExperiment(a,v,{...t,start:{...t.start,box:{...box,left:16.125}}},true);
  assert.equal(moved.geometry,false);assert.equal(moved.quietEvidence,null,'never compare quiet RGB across different physical coordinates');
});

test('fresh Energy Shield replay occurs only after exact original failing witness and can never accept it',async t=>{
  const output=t.mock.method(console,'error',()=>{});
  for(const kind of ['original-pass','unrelated','paired','fresh-unavailable','budget']){
    const original=Error('strict original physical witness'),calls=[];let origin=1,clock=0;
    const arm={
      evaluate:async s=>{assert.equal(s,'performance.timeOrigin');return origin;},
      viewport:async width=>{assert.equal(width,1440);calls.push('viewport');},
      reload:async prior=>{assert.equal(prior,origin);calls.push('reload');origin++;if(kind==='budget')clock=30_000;},
      now:()=>clock,
    };
    const promise=compareEnergyShieldAfterOriginalFailure(async mode=>{
      if(!mode.fresh){calls.push('strict');if(kind==='original-pass')return 'only normal verdict';
        if(kind!=='unrelated')mode.originalRestoreError(original);
        throw original;
      }
      const {method,previousOrigin}=mode.fresh;calls.push(method);
      assert.equal(previousOrigin,origin-1);
      if(kind==='fresh-unavailable')throw Error('no comparable fresh fixture');
      const pixel=[[[5,8,15]]];
      return {method,previousOrigin,host:{origin,button:['BUTTON','button']},start:{},timing:{},probes:[{edge:0,painted:true,points:[[8,5]]}],
        natural:pixel,restored:pixel,quiet:pixel,oracleError:null};
    },arm);
    if(kind==='original-pass')assert.equal(await promise,'only normal verdict');
    else await assert.rejects(promise,error=>error===original);
    const extra=kind==='paired'?['viewport','reload','transparent','viewport','reload','visibility']:
      kind==='fresh-unavailable'?['viewport','reload','transparent']:kind==='budget'?['viewport','reload']:[];
    assert.deepEqual(calls,['strict',...extra]);
  }
  const text=output.mock.calls.map(call=>call.arguments[0]);
  assert.equal(text.length,4);
  assert.match(text[0],/^Energy Shield fresh independent paint comparison: .*\"exactRestore\":true/);
  assert.match(text[1],/single-outer clip experiment inconclusive/);
  assert.match(text[2],/unavailable: no comparable fresh fixture$/);
  assert.match(text[3],/comparison replay budget elapsed$/);
});

test('controlled single-outer experiment only runs after reproducing strict original and under the existing deadline',async t=>{
  let reporterFault=false;const output=t.mock.method(console,'error',()=>{if(reporterFault)throw Error('diagnostic reporter unavailable');});
  for(const kind of ['supported','control-stops','geometry-mismatch','deadline','treatment-error','reporter-fault']){
    reporterFault=kind==='reporter-fault';
    const original=Error('unchanged original strict object'),calls=[];let origin=1,clock=0,reloads=0;
    const box={left:16,top:432,width:32,height:32},ink=[80,180,255,255],probes=energyShieldRingProbes(box,1);
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40])),natural=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const drift=structuredClone(natural),edge=probes.findIndex(p=>p.painted);
    drift[edge]=drift[edge].map(()=>[79,179,254]);
    const native={tag:'BUTTON',pseudoPointer:'none',hit:[true,false,false,false,false]};
    const fail='actual Energy Shield natural ring restores pixel-for-pixel';
    await assert.rejects(compareEnergyShieldAfterOriginalFailure(async mode=>{
      if(!mode.fresh){calls.push('original');mode.originalRestoreError(original);throw original;}
      const {method,previousOrigin,outerClip}=mode.fresh;
      calls.push(outerClip??method);
      if(kind==='treatment-error'&&outerClip==='treatment')throw Error('treatment native frame unavailable');
      const exact=outerClip==='treatment'||kind==='control-stops'&&outerClip==='control';
      return {method,previousOrigin,host:{origin,preferences:[false,false]},start:{ink,
        box:kind==='geometry-mismatch'&&method==='visibility'?{...box,top:432.25}:box,
        control:outerClip==='treatment'?{...shape,ring:singleOuterRing}:shape},timing:{scroll:[0,10],animations:[]},probes,natural,quiet,
        restored:exact?natural:drift,oracleError:exact?null:fail,
        ...(outerClip?{outerClip:{mode:outerClip,originalRing:shape.ring,native}}:{})};
    },{
      evaluate:async expression=>{assert.equal(expression,'performance.timeOrigin');return origin;},
      viewport:async width=>{assert.equal(width,1440);calls.push('viewport');},
      reload:async prior=>{assert.equal(prior,origin);origin++;reloads++;calls.push('reload');
        if(kind==='deadline'&&reloads===3)clock=30_000;},
      now:()=>clock,
    }),error=>error===original);
    const first=['original','viewport','reload','control','viewport','reload','visibility'];
    const rest=['control-stops','geometry-mismatch'].includes(kind)?[]:
      kind==='deadline'?['viewport','reload']:['viewport','reload','treatment'];
    assert.deepEqual(calls,[...first,...rest],kind);
  }
  const messages=output.mock.calls.map(row=>row.arguments[0]);
  assert.ok(messages.some(line=>/single-outer clip experiment: .*"verdict":"redundant-outer-clip-supported"/.test(line)));
  assert.equal(messages.filter(line=>line.includes('single-outer clip experiment inconclusive:')).length,2);
  assert.ok(messages.some(line=>/single-outer clip experiment unavailable: .*replay budget elapsed/.test(line)));
  assert.ok(messages.some(line=>line.endsWith('treatment native frame unavailable')));
});

test('installed-only positioning arms stay inside the matched three-replay budget and original error',async t=>{
  const output=t.mock.method(console,'error',()=>{});
  for(const kind of ['supported','missing-position-control','budget','geometry-mismatch']){
    const original=Error('unchanged original installed strict error'),calls=[];let origin=1,clock=0,reloads=0;
    const box={left:16,top:432.125,width:32,height:36},ink=[80,180,255,255],probes=energyShieldRingProbes(box,1),stock={...shape,height:36};
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40])),natural=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const drift=structuredClone(natural),edge=probes.findIndex(p=>p.painted);drift[edge]=drift[edge].map(()=>[79,179,254]);
    const native={tag:'BUTTON',pseudoPointer:'none',hit:[true,false,false,false,false]};
    const position={bounds:[16,432.125,48,468.125],parent:['DIV','root',[64,412.125,241,488.125]],
      position:'absolute',top:'38px',translate:'0px -50%',transform:'none',stockUtilities:[true,true]};
    const fail='actual Energy Shield natural ring restores pixel-for-pixel';
    await assert.rejects(compareEnergyShieldAfterOriginalFailure(async mode=>{
      if(!mode.fresh){calls.push('original');mode.originalRestoreError(original);throw original;}
      const {method,previousOrigin,outerClip,positionExperiment}=mode.fresh;
      assert.equal(!!positionExperiment,!!outerClip,'untouched visibility never receives a position override');
      calls.push(outerClip??method);
      const treated=outerClip==='treatment';
      const receipt=outerClip?{mode:outerClip,originalRing:stock.ring,native,
        ...(kind==='missing-position-control'&&outerClip==='control'?{}:{position:{before:position,
          after:treated?{...position,top:'20px',translate:'none'}:position}})}:null;
      return {method,previousOrigin,host:{origin,preferences:[false,false]},start:{ink,box:
        kind==='geometry-mismatch'&&method==='visibility'?{...box,left:16.125}:box,control:treated?{...stock,ring:singleOuterRing}:stock},
        timing:{scroll:[0,10],animations:[]},probes,natural,quiet,restored:treated?natural:drift,oracleError:treated?null:fail,
        ...(receipt?{outerClip:receipt}:{})};
    },{
      evaluate:async()=>origin,viewport:async()=>{calls.push('viewport');},
      reload:async()=>{calls.push('reload');origin++;reloads++;if(kind==='budget'&&reloads===3)clock=30_000;},
      now:()=>clock,installedPositionExperiment:true,
    }),error=>error===original);
    const first=['original','viewport','reload','control','viewport','reload','visibility'];
    const rest=['missing-position-control','geometry-mismatch'].includes(kind)?[]:
      kind==='budget'?['viewport','reload']:['viewport','reload','treatment'];
    assert.deepEqual(calls,[...first,...rest],kind);
  }
  const messages=output.mock.calls.map(row=>row.arguments[0]);
  assert.ok(messages.some(line=>line.includes('matched-no-op-outer-and-stock-position-control')));
  assert.ok(messages.some(line=>line.includes('"verdict":"combined-outer-and-stock-offset-supported"')));
  assert.ok(messages.some(line=>line.includes('comparison replay budget elapsed')));
  assert.equal(messages.filter(line=>line.includes('single-outer clip experiment inconclusive:')).length,2);
});
