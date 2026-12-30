import assert from 'node:assert/strict';
import { assertBrowserOutline, assertForcedFocus } from './outline-pixel-contract.mjs';

function snapshot(id, formId, name) {
  const root = document.getElementById(id);
  const form = document.getElementById(formId);
  const indicator = root?.querySelector('.arise-segmented-control__indicator');
  if (!root || !form || !indicator) return null;
  const bounds = element => {
    const {left,right,top,bottom,width,height} = element.getBoundingClientRect();
    return {left,right,top,bottom,width,height};
  };
  // On the narrow real viewport, retain measured owner geometry, not
  // inferred dimensions. The diagnostics make page-level overflow, a
  // grid minimum, an offset viewport or a product control identifiable.
  const clientWidth=document.documentElement.clientWidth;
  const layoutBox=element=>{
    if(!element)return null;
    const computed=getComputedStyle(element);
    return {...bounds(element),id:element.id||null,tag:element.tagName,slot:element.getAttribute('data-slot'),
      clientWidth:element.clientWidth,scrollWidth:element.scrollWidth,display:computed.display,
      gridTracks:computed.gridTemplateColumns,minInline:computed.minInlineSize,maxInline:computed.maxInlineSize,
      overflowX:computed.overflowX};
  };
  const layout=innerWidth<=320?{
    page:{innerWidth,clientWidth,scrollWidth:document.documentElement.scrollWidth,
      bodyScrollWidth:document.body.scrollWidth,scrollX,scrollY},
    hosts:{provider:layoutBox(document.getElementById('root')),main:layoutBox(root.closest('main')),
      section:layoutBox(root.closest('#segment-contract')),form:layoutBox(form),root:layoutBox(root)},
    offenders:[...document.body.querySelectorAll('*')].map(element=>{
      const box=layoutBox(element);
      const excess=Math.max(0,-box.left,box.right-clientWidth,box.clientWidth>0?box.scrollWidth-box.clientWidth:0);
      return {box,excess};
    }).filter(({box,excess})=>box.width>0&&box.height>0&&excess>1)
      .sort((a,b)=>b.excess-a.excess).slice(0,6).map(({box,excess})=>({...box,excess})),
  }:undefined;
  const style = getComputedStyle(indicator);
  return {
    root: {...bounds(root), role:root.getAttribute('role'), label:root.getAttribute('aria-label'),
      orientation:root.getAttribute('aria-orientation'), disabled:root.getAttribute('aria-disabled'),
      required:root.getAttribute('aria-required'), readOnly:root.getAttribute('aria-readonly'),
      clientWidth:root.clientWidth,scrollWidth:root.scrollWidth},
    indicator: {...bounds(indicator), visible:indicator.hasAttribute('data-visible'),
      hidden:indicator.getAttribute('aria-hidden'), display:style.display,
      duration:style.transitionDuration.split(',').map(parseFloat),
      current:Object.fromEntries(['top','left','width','height'].map(key=>[key,parseFloat(style[key])])),
      target:Object.fromEntries(['top','left','width','height'].map(key=>[key,parseFloat(style.getPropertyValue('--segmented-control-indicator-'+key))])),
      geometryAnimations:indicator.getAnimations().filter(animation=>!['finished','idle'].includes(animation.playState)&&
        ['top','left','width','height'].includes(animation.transitionProperty)).map(animation=>animation.transitionProperty)},
    buttons: [...root.querySelectorAll('button[role=radio]')].map(button => ({
      ...bounds(button), id:button.id, selected:button.getAttribute('aria-checked')==='true',
      disabled:button.disabled, ariaDisabled:button.getAttribute('aria-disabled'), tab:button.tabIndex,
      nativeType:button.type, focus:document.activeElement===button, focusVisible:button.matches(':focus-visible'),
      outline:getComputedStyle(button).outlineStyle, outlineWidth:parseFloat(getComputedStyle(button).outlineWidth),
      decoration:getComputedStyle(button).textDecorationLine, border:getComputedStyle(button).borderTopColor,
    })),
    inputs: [...root.querySelectorAll('input[type=radio]')].map(input => ({
      name:input.name,value:input.value,required:input.required,disabled:input.disabled,
      checked:input.checked,form:input.form?.id,hidden:input.getAttribute('aria-hidden'),tab:input.tabIndex,
    })),
    value:new FormData(form).get(name),
    valid:form.matches(':valid'),
    viewport:clientWidth,innerWidth,pageScrollWidth:document.documentElement.scrollWidth,
    layout,
    forced:matchMedia('(forced-colors: active)').matches,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

function selected(state, value, { keyboard = false, paint = false } = {}) {
  assert.ok(state, 'missing packed public SegmentedControl');
  const id = 'segment-' + value;
  const checked = state.buttons.filter(item => item.selected);
  assert.deepEqual(checked.map(item=>item.id),[id],'radio selection');
  assert.deepEqual(state.buttons.filter(item=>!item.disabled&&item.tab===0).map(item=>item.id),[id],'single enabled Tab stop');
  assert.equal(state.value,value,'native submitted value');
  assert.deepEqual(state.inputs.filter(item=>item.checked).map(item=>item.value),[value]);
  const button = checked[0];
  if (keyboard) {
    assert.equal(button.focus,true);
    assert.equal(button.focusVisible,true);
    assert.equal(button.outline,'solid');
    assert.ok(button.outlineWidth>=2);
  }
  if (paint) {
    assert.equal(state.indicator.visible,true);
    assert.equal(state.indicator.hidden,'true');
    for (const edge of ['left','right','top','bottom']) assert.ok(Math.abs(state.indicator[edge]-button[edge])<1.5,
      'actual decorative indicator was not aligned to radio: '+edge);
  }
  return button;
}

/** Check the actual fixture owners as well as the actual radio target boxes. */
export function assertSegmentViewport(state) {
  const geometry=JSON.stringify(state?.layout??null);
  const fail=message=>message+': '+geometry;
  const viewport=state?.viewport;
  const page=state?.layout?.page;
  const bounded=box=>box&&Number.isFinite(box.left)&&Number.isFinite(box.right)&&
    box.width>0&&box.left>=-1&&box.right<=viewport+1;
  assert.ok(page&&page.innerWidth===320&&viewport>0&&viewport<=320&&page.clientWidth===viewport,
    fail('missing measured 320px viewport'));
  assert.ok(page.scrollWidth<=viewport+1&&page.bodyScrollWidth<=viewport+1,
    fail('page horizontal overflow'));
  assert.ok(Math.abs(page.scrollX)<=1,fail('horizontal viewport offset'));
  for(const name of ['provider','main','section','form','root']){
    assert.ok(bounded(state.layout.hosts?.[name]),fail(name+' escapes viewport'));
  }
  assert.ok(bounded(state.root),fail('segmented root escapes viewport'));
  assert.ok(state.buttons.every(item=>item.left>=-1&&item.right<=viewport+1&&item.height>=44),
    fail('segmented item escapes viewport or is too short'));
}

/** A responsive snap must already be at the measured radio target, not on an obsolete interpolated rectangle. */
export function assertSegmentResizeSnap(state,value,width) {
  const checked=selected(state,value,{keyboard:true,paint:true});
  const diagnostic=JSON.stringify({width,viewport:state.viewport,root:state.root,indicator:state.indicator,checked});
  assert.equal(state.innerWidth,width);
  assert.equal(state.reduced,false);assert.equal(state.forced,false);
  assert.ok(state.pageScrollWidth<=state.viewport+1,'document horizontal overflow after resize: '+diagnostic);
  assert.ok(state.root.left>=-1&&state.root.right<=state.viewport+1,'root outside resized viewport: '+diagnostic);
  assert.ok(state.root.scrollWidth<=state.root.clientWidth+1,'indicator causes local scroll overflow: '+diagnostic);
  assert.ok(state.buttons.every(item=>item.left>=-1&&item.right<=state.viewport+1&&item.height>=44),
    'resized radio target escapes viewport or is too short: '+diagnostic);
  for(const key of ['top','left','width','height']){
    const actual=state.indicator.current[key],target=state.indicator.target[key];
    assert.ok(Number.isFinite(actual)&&Number.isFinite(target)&&Math.abs(actual-target)<1.5,
      'resized indicator has stale '+key+' geometry: '+diagnostic);
  }
  assert.deepEqual(state.indicator.geometryAnimations,[],'resize started a geometric transition: '+diagnostic);
}

/** Runs unchanged in both installed private direct and generated-wrapper apps. */
export async function assertPackedSegmentedControls({send,evaluate,click,key,settle,viewport,poll,health,waitText}) {
  const read = (id='segment-mode',form='segment-mode-form',name='mode') =>
    evaluate('('+snapshot.toString()+')('+[id,form,name].map(value=>JSON.stringify(value)).join(',')+')');
  const vertical = () => read('segment-vertical','segment-vertical-form','density');
  const verify = (label, callback) => poll(label,async()=>{await callback();return true;},health);
  const focusBefore = async id => {
    await evaluate('document.getElementById('+JSON.stringify(id)+').focus()');
    await key('Tab','Tab',9);
  };
  const right = () => key('ArrowRight','ArrowRight',39);
  const left = () => key('ArrowLeft','ArrowLeft',37);
  const media = (reduced,forced) => send('Emulation.setEmulatedMedia',{features:[
    {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
    {name:'forced-colors',value:forced?'active':'none'},
  ]});
  // The same real width/scroll/settle boundary used by the outer width
  // gate. No polling or extra transition wait for a responsive resize.
  const resizeStep=async (width,readState,value)=>{
    await viewport(width);
    await evaluate('window.scrollTo({top:0,left:0,behavior:"instant"})');
    await settle();
    assertSegmentResizeSnap(await readState(),value,width);
  };
  const transitionRuns=(id,property)=>evaluate('window.__ariseSegmentMotion?.runs['+JSON.stringify(id+':'+property)+']??0');
  try {
    await waitText('segment-ref-tags','DIV/BUTTON/SPAN');
    await click('#segment-swap-ref');
    await waitText('segment-ref-events','callback:SPAN:object-clear');
    await waitText('segment-ref-tags','DIV/BUTTON/');
    await click('#segment-swap-ref');
    await waitText('segment-ref-events','callback:SPAN:object-clear/callback-cleanup');
    await waitText('segment-ref-tags','DIV/BUTTON/SPAN');
    await evaluate(`(() => {
      const controller=new AbortController(),runs={};
      for(const id of ['segment-mode','segment-vertical']){
        const indicator=document.getElementById(id).querySelector('.arise-segmented-control__indicator');
        indicator.addEventListener('transitionrun',event=>{
          if(event.target===indicator&&event.isTrusted){
            const key=id+':'+event.propertyName;
            runs[key]=(runs[key]??0)+1;
          }
        },{signal:controller.signal});
      }
      window.__ariseSegmentMotion={runs,stop:()=>controller.abort()};
    })()`);
    await verify('empty required form and genuine native radio inputs',async()=>{
      const state=await read();
      assert.deepEqual([state.root.role,state.root.label,state.root.orientation,state.root.required],['radiogroup','Consumer mode','horizontal','true']);
      assert.deepEqual(state.buttons.map(item=>item.id),['segment-scan','segment-blocked','segment-hold']);
      assert.ok(state.buttons.every(item=>item.nativeType==='button'&&!item.selected));
      assert.equal(state.buttons[1].disabled,true);
      assert.equal(state.value,null); assert.equal(state.valid,false);
      assert.equal(state.indicator.visible,false);
      assert.deepEqual(state.inputs.map(item=>[item.name,item.value,item.form,item.hidden,item.tab,item.disabled]),
        [['mode','scan','segment-mode-form','true',-1,false],['mode','blocked','segment-mode-form','true',-1,true],['mode','hold','segment-mode-form','true',-1,false]]);
      assert.ok(state.inputs[0].required&&state.inputs[2].required);
    });
    // Real submit button and native browser constraint validation, not an
    // application-side fake FormData event.
    await click('#segment-submit'); await settle();
    await waitText('segment-submissions','0');
    assert.equal((await read()).valid,false);
    await click('#segment-scan');
    await waitText('segment-mode-state','scan');
    await waitText('segment-mode-change','item-press:accepted');
    await verify('scan submitted only by explicit form submission',async()=>{
      const state=await read(); selected(state,'scan',{paint:true}); assert.equal(state.valid,true);
    });
    await waitText('segment-submissions','0');
    await click('#segment-hold');
    await waitText('segment-mode-change','item-press:cancelled');
    await waitText('segment-mode-state','scan');
    assert.equal((await read()).value,'scan');
    await click('#segment-unlock');
    await focusBefore('segment-before');
    await verify('native Tab reaches accepted selected radio',async()=>selected(await read(),'scan',{keyboard:true,paint:true}));
    const normalArrowRuns=await transitionRuns('segment-mode','left');
    await right();
    await waitText('segment-mode-state','hold');
    await waitText('segment-mode-change','list-navigation:accepted');
    await verify('trusted arrow skips disabled radio and aligns indicator',async()=>{
      const state=await read(); selected(state,'hold',{keyboard:true,paint:true});
      assert.ok(state.indicator.duration.some(value=>value>0));
      assert.ok(await transitionRuns('segment-mode','left')>normalArrowRuns,'ordinary accepted selection did not run a real left transition');
    });
    await assertBrowserOutline(send,evaluate,{selector:'#segment-indicator',cuts:[8,0,8,0],stroke:1});
    // The selected trailing radio moves left and shrinks at the real
    // 768px viewport. Both the first shrink and growth must already fit.
    await resizeStep(768,()=>read(),'hold');
    await resizeStep(1440,()=>read(),'hold');
    const afterResizeRuns=await transitionRuns('segment-mode','left');
    await left();
    await waitText('segment-mode-state','scan');
    await verify('normal selection animation is restored after layout snap',async()=>{
      selected(await read(),'scan',{keyboard:true,paint:true});
      assert.ok(await transitionRuns('segment-mode','left')>afterResizeRuns,'normal left transition did not resume');
    });
    await right();
    await waitText('segment-mode-state','hold');
    await verify('restored trailing selection remains submitted as hold',async()=>selected(await read(),'hold',{keyboard:true,paint:true}));
    console.log('PASS: actual horizontal trailing-selected indicator snaps on strict resize and later keyboard selection animates');
    await click('#segment-submit');
    await waitText('segment-submitted','hold');
    await waitText('segment-submissions','1');
    await click('#segment-disable');
    await verify('disabled group has no tab stop or native successful controls',async()=>{
      const state=await read();
      assert.equal(state.root.disabled,'true');
      assert.ok(state.buttons.every(item=>item.ariaDisabled==='true'));
      assert.ok(state.buttons.filter(item=>!item.disabled).every(item=>item.tab===-1));
      assert.ok(state.inputs.every(item=>item.disabled));
      assert.equal(state.value,null);assert.equal(state.valid,true);
    });
    await click('#segment-scan');
    await waitText('segment-mode-state','hold');
    assert.equal((await read()).value,null);
    await click('#segment-disable');
    await verify('reenabled group preserves controlled selection',async()=>selected(await read(),'hold'));
    await click('#segment-readonly');
    await focusBefore('segment-before');
    await verify('read-only selected radio still receives keyboard focus',async()=>selected(await read(),'hold',{keyboard:true}));
    await left();
    await verify('read-only arrow moves focus without changing submitted selection',async()=>{
      const state=await read();
      assert.equal(state.root.readOnly,'true');assert.equal(state.value,'hold');
      assert.equal(state.buttons.find(item=>item.id==='segment-scan').focus,true);
      assert.deepEqual(state.buttons.filter(item=>item.selected).map(item=>item.id),['segment-hold']);
    });
    await click('#segment-readonly');
    await media(true,false); await settle();
    await focusBefore('segment-before');
    // Leaving the read-only group restores the selected enabled entry
    // stop. Test a genuinely changed value in reduced motion.
    await verify('keyboard re-entry after read-only mode',async()=>selected(await read(),'hold',{keyboard:true}));
    const destination='scan';
    await left();
    await waitText('segment-mode-state',destination);
    await verify('reduced motion leaves native controls functional',async()=>{
      const state=await read(); selected(state,destination,{keyboard:true,paint:true});
      assert.equal(state.reduced,true);assert.ok(state.indicator.duration.every(value=>value===0));
    });
    await viewport(320); await media(true,true); await settle();
    await evaluate(`(() => {
      document.getElementById("segment-mode").scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
      // Normalize horizontal scroll just as the other packed width gate
      // does. Do not hide actual overflow or change vertical/focus state.
      window.scrollTo({top:window.scrollY,left:0,behavior:"instant"});
    })()`);
    await settle();
    await verify('320px forced-colors control retains contrast and target bounds',async()=>{
      const state=await read();
      const button=selected(state,destination,{keyboard:true});
      assert.equal(state.forced,true); assert.equal(state.indicator.display,'none');
      assert.match(button.decoration,/underline/);
      assertSegmentViewport(state);
    });
    await assertForcedFocus(evaluate,{selector:'#segment-'+destination,minWidth:2});
    const highlight=await evaluate(`(() => {
      const probe=document.createElement('span');
      probe.hidden=true;probe.style.color='Highlight';probe.style.forcedColorAdjust='none';
      document.body.append(probe);
      try{return getComputedStyle(probe).color;}finally{probe.remove();}
    })()`);
    assert.equal((await read()).buttons.find(item=>item.selected).border,highlight,'forced-color selection uses a visible system edge');
    await media(false,false); await viewport(1440);
    await verify('uncontrolled vertical group initial native value',async()=>{
      const state=await vertical();selected(state,'one',{paint:true});assert.equal(state.root.orientation,'vertical');
      assert.ok(state.inputs.every(item=>item.form==='segment-vertical-form'&&item.name==='density'),'external native form association');
    });
    await focusBefore('segment-vertical-before');
    await verify('vertical group genuine Tab',async()=>selected(await vertical(),'one',{keyboard:true}));
    const normalVerticalRuns=await transitionRuns('segment-vertical','top');
    await key('ArrowDown','ArrowDown',40);
    await waitText('segment-vertical-change','list-navigation');
    await verify('vertical arrow updates real uncontrolled value',async()=>{
      selected(await vertical(),'two',{keyboard:true,paint:true});
      assert.ok(await transitionRuns('segment-vertical','top')>normalVerticalRuns,'ordinary vertical selection did not run a real top transition');
    });
    await resizeStep(768,vertical,'two');
    await resizeStep(1440,vertical,'two');
    const afterVerticalResize=await transitionRuns('segment-vertical','top');
    await click('#segment-reset');
    await waitText('segment-vertical-change','reset');
    await verify('native form reset restores uncontrolled default',async()=>{
      selected(await vertical(),'one',{paint:true});
      assert.ok(await transitionRuns('segment-vertical','top')>afterVerticalResize,'normal reset transition did not resume');
    });
    console.log('PASS: actual vertical indicator snaps on strict resize and native reset still animates');
    console.log('PASS: installed Vercel UI SDK Arise SegmentedControl refs, native required form, cancellation, disabled/read-only, keyboard, cut perimeter, reduced/forced colors, vertical selection and native reset');
  } finally {
    await evaluate('window.__ariseSegmentMotion?.stop(); delete window.__ariseSegmentMotion');
    await media(false,false);
    await viewport(1440);
  }
}
