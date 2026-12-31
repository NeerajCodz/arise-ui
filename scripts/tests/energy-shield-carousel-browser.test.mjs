import assert from 'node:assert/strict';
import test from 'node:test';
import {assertDefaultCarouselSample} from '../default-carousel-browser.mjs';
import {energyShieldRingProbes,assertEnergyShieldRingPixels} from '../energy-shield-carousel-shape.mjs';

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
