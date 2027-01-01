import assert from 'node:assert/strict';
import test from 'node:test';
import {assertDefaultCarouselSample} from '../default-carousel-browser.mjs';
import {energyShieldRingProbes,assertEnergyShieldRingPixels,assertEnergyShieldPointedOutline} from '../energy-shield-carousel-shape.mjs';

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
    const selector='#energy-original',box={left:32.25,top:20.5,width:32,height:32},viewport=[1440,900],ink=[80,180,255,255];
    const probes=energyShieldRingProbes(box,1),edge=probes.findIndex(p=>p.painted);
    const paint=probes.map(p=>p.points.map(()=>p.painted?ink.slice(0,3):[25,30,40]));
    const quiet=probes.map(p=>p.points.map(()=>[25,30,40]));
    if(kind==='gap'||kind==='reporter-fault')paint[edge]=quiet[edge];
    const restored=paint.map((row,i)=>kind==='restoration'&&i===edge?quiet[edge]:row),captureRows=[paint,quiet,restored,restored];
    const state={box,viewport,dpr:1,ink,forced:false,focus:false,control:shape};
    let screenshots=0,hidden=false,cleanups=0,layoutReads=0;
    let options;
    const messages=[];
    const witness=assertEnergyShieldPointedOutline({selector,focused:false,settle:async()=>{},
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
      }});
    if(kind==='pass')await witness;
    else {
      let strictError;
      try { assertEnergyShieldRingPixels(probes,paint,quiet,restored,ink); }
      catch(error) { strictError=error; }
      assert.ok(strictError,'fixture must hit the original strict oracle');
      await assert.rejects(witness,error=>{
        assert.equal(error.code,strictError.code);
        assert.equal(error.message,strictError.message,'reporting must not change or replace the assertion');
        return true;
      });
    }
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
