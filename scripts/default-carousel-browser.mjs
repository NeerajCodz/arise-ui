import assert from 'node:assert/strict';
import {assertEnergyShieldCarouselShape,assertEnergyShieldPointedOutline,captureEnergyShieldFreshCycle,describeEnergyShieldFreshPair,describeEnergyShieldOuterClipExperiment} from './energy-shield-carousel-shape.mjs';

// Observe the actual mounted Default carousel's native viewport, physical
// slide geometry and trusted input. No test state drives the Embla instance.
function installDefaultCarouselObservation(cases) {
  const rows=cases.map(({name,selector,marker='default',prefix='carousel-motion'})=>{
    const root=document.querySelector(selector),viewport=root?.querySelector(':scope > .overflow-hidden');
    const track=viewport?.firstElementChild;
    const slides=[...(track?.children??[])].filter(node=>node.getAttribute('aria-roledescription')==='slide');
    const navAttr='data-arise-'+marker+'-carousel-nav';
    const prev=root?.querySelector('['+navAttr+'="previous"]');
    const next=root?.querySelector('['+navAttr+'="next"]');
    return root&&viewport&&track&&slides.length===3&&prev&&next?{name,selector,marker,prefix,navAttr,root,viewport,track,slides,prev,next,trace:null}:null;
  });
  if(rows.some(row=>!row))return false;
  const geometry=row=>{
    const view=row.viewport.getBoundingClientRect(),track=row.track.getBoundingClientRect();
    const slides=row.slides.map(slide=>{
      const r=slide.getBoundingClientRect();
      return {id:slide.id,tag:slide.tagName,role:slide.getAttribute('role'),description:slide.getAttribute('aria-roledescription'),
        x:r.left-view.left,width:r.width,
        visible:Math.max(0,Math.min(r.right,view.right)-Math.max(r.left,view.left)),
        distance:Math.abs((r.left+r.right)/2-(view.left+view.right)/2)};
    });
    const physical=slides.reduce((best,slide,index)=>slide.distance<slides[best].distance?index:best,0);
    return {x:track.left-view.left,width:view.width,height:view.height,physical,slides};
  };
  const record=event=>{
    const row=rows.find(candidate=>candidate.root.contains(event.target));
    if(!row?.trace?.recording)return;
    row.trace.events.push({type:event.type,key:event.key??null,trusted:event.isTrusted,prevented:event.defaultPrevented,
      nav:event.target.closest?.('['+row.navAttr+']')?.getAttribute(row.navAttr)??null,
      target:event.target.id||null,root:event.target===row.root});
  };
  document.addEventListener('click',record);
  document.addEventListener('keydown',record);
  const snapshot=()=>({
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,forced:matchMedia('(forced-colors: active)').matches,
    refCount:document.getElementById(rows[0].prefix+'-ref-count')?.textContent,
    focus:document.activeElement?.id,focusVisible:document.activeElement?.matches(':focus-visible'),
    rows:rows.map(row=>{
      const {name,selector,marker,prefix,navAttr,root,viewport,track,slides,prev,next}=row;
      const receipt=document.getElementById(prefix+'-'+name+'-api')?.textContent;
      const viewCss=getComputedStyle(viewport);
      const pillShape=marker==='pill'?{
        rootRem:parseFloat(getComputedStyle(document.documentElement).fontSize),
        cornerRadii:[viewCss.borderTopLeftRadius,viewCss.borderTopRightRadius,viewCss.borderBottomRightRadius,viewCss.borderBottomLeftRadius],
        pillThemedControls:[prev,next].map(button=>{
          const css=getComputedStyle(button);
          return {
            visualType:button.getAttribute('data-type'),
            utilities:['rounded-full','border-2','border-[var(--ac-border)]','bg-[var(--ac-bg)]'].map(name=>button.classList.contains(name)),
            borderWidths:[css.borderTopWidth,css.borderRightWidth,css.borderBottomWidth,css.borderLeftWidth],
          };
        }),
      }:{};
      const tacticalShape=marker==='tactical'?{
        forced:matchMedia('(forced-colors: active)').matches,
        tacticalEffects:name==='gallery'?document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]')
          ?.getAttribute('aria-pressed'):'true',
        overflow:[viewCss.overflowX,viewCss.overflowY],
        trackRef:track.dataset.carouselCallerRef,
        tacticalCallerTrack:track.classList.contains('tactical-carousel-caller-track')&&track.style.outlineOffset==='7px'&&
          track.getAttribute('aria-label')==='Caller Tactical HUD slide track'&&!viewport.classList.contains('tactical-carousel-caller-track')&&
          viewport.style.outlineOffset===''&&!viewport.hasAttribute('aria-label'),
        tacticalThemedControls:[prev,next].map(button=>{
          const gradients=paint=>(paint.match(/linear-gradient\(/g)??[]).length;
          return {
            visualType:button.getAttribute('data-type'),
            utilities:['arise-forced-focus','bg-[var(--th-surface)]/80','text-[var(--th-primary)]','before:bg-[length:100%_4px]']
              .map(name=>button.classList.contains(name)),
            brackets:gradients(button.style.backgroundImage),
            renderedBrackets:gradients(getComputedStyle(button).backgroundImage),
            scanline:gradients(getComputedStyle(button,'::before').backgroundImage)===1,
          };
        }),
      }:{};
      const compactShape=marker==='compact'?(() => {
        const radii=css=>[css.borderTopLeftRadius,css.borderTopRightRadius,css.borderBottomRightRadius,css.borderBottomLeftRadius];
        return {
          overflow:[viewCss.overflowX,viewCss.overflowY],
          compactViewportRadii:radii(viewCss),
          compactCallerTrack:track.classList.contains('compact-carousel-caller-track')&&track.style.outlineOffset==='7px'&&
            track.getAttribute('aria-label')==='Caller Compact slide track'&&track.dataset.carouselCallerRef===undefined&&
            !viewport.classList.contains('compact-carousel-caller-track')&&viewport.style.outlineOffset===''&&
            !viewport.hasAttribute('aria-label')&&viewport.dataset.carouselCallerRef==='DIV',
          compactThemedControls:[prev,next].map(button=>{
            const css=getComputedStyle(button);
            return {
              visualType:button.getAttribute('data-type'),
              utilities:['font-mono','rounded-none','duration-75','arise-forced-focus','border-[var(--cp-border)]',
                'text-[var(--cp-text)]','focus-visible:ring-[var(--cp-accent)]'].map(name=>button.classList.contains(name)),
              radii:radii(css),
              borderWidths:[css.borderTopWidth,css.borderRightWidth,css.borderBottomWidth,css.borderLeftWidth],
            };
          }),
        };
      })():{};
      const dataPanelShape=marker==='data-panel'?(() => {
        const radii=css=>[css.borderTopLeftRadius,css.borderTopRightRadius,css.borderBottomRightRadius,css.borderBottomLeftRadius];
        return {
          dataPanelOverflow:[viewCss.overflowX,viewCss.overflowY],
          dataPanelViewportRadii:radii(viewCss),
          dataPanelCallerTrack:track.classList.contains('data-panel-carousel-caller-track')&&track.style.outlineOffset==='7px'&&
            track.getAttribute('aria-label')==='Caller Data Panel slide track'&&track.dataset.carouselCallerRef===undefined&&
            !viewport.classList.contains('data-panel-carousel-caller-track')&&viewport.style.outlineOffset===''&&
            !viewport.hasAttribute('aria-label')&&viewport.dataset.carouselCallerRef==='DIV',
          dataPanelThemedControls:[prev,next].map(button=>{
            const css=getComputedStyle(button);
            return {
              visualType:button.getAttribute('data-type'),
              utilities:['font-mono','rounded-none','duration-300','arise-forced-focus','border-[var(--dp-border)]',
                'text-[var(--dp-data)]','focus-visible:ring-[var(--dp-accent)]'].map(name=>button.classList.contains(name)),
              radii:radii(css),
              borderWidths:[css.borderTopWidth,css.borderRightWidth,css.borderBottomWidth,css.borderLeftWidth],
            };
          }),
        };
      })():{};
      const energyShape=marker==='energy'?(()=>{
        const forced=matchMedia('(forced-colors: active)').matches;
        const effectsControl=name==='gallery'?document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]'):
          document.getElementById(prefix+'-effects');
        const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');
        const alpha=paint=>{context.clearRect(0,0,1,1);context.fillStyle=paint;context.fillRect(0,0,1,1);return context.getImageData(0,0,1,1).data[3];};
        return {forced,energyEffects:effectsControl?.getAttribute('aria-pressed'),
          overflow:[viewCss.overflowX,viewCss.overflowY],
          energyCallerTrack:track.classList.contains('energy-carousel-caller-track')&&track.style.outlineOffset==='7px'&&
            track.getAttribute('aria-label')==='Caller Energy Shield slide track'&&track.dataset.carouselCallerRef===undefined&&
            !viewport.classList.contains('energy-carousel-caller-track')&&viewport.style.outlineOffset===''&&
            !viewport.hasAttribute('aria-label')&&viewport.dataset.carouselCallerRef==='DIV',
          energyThemedControls:[prev,next].map(button=>{
            const css=getComputedStyle(button),pseudo=getComputedStyle(button,'::before'),{width,height}=button.getBoundingClientRect();
            const focusVisible=button===document.activeElement&&button.matches(':focus-visible');
            let systemPaint;
            if(forced){
              const probe=document.createElement('span');probe.style.cssText='position:absolute;visibility:hidden;forced-color-adjust:none';
              probe.style.color=focusVisible?'Highlight':button.disabled?'GrayText':'CanvasText';
              document.body.append(probe);systemPaint=getComputedStyle(probe).color;probe.remove();
            }
            return {width,height,focusVisible,visualType:button.getAttribute('data-type'),
              utilities:['arise-energy-button','cyber-shape-frame','cyber-shape-hex-pointed','font-bold','rounded'].map(c=>button.classList.contains(c)),
              clipPath:css.clipPath,ring:pseudo.clipPath,ringWidth:css.getPropertyValue('--_cyber-render-width').trim(),
              ringPaint:pseudo.backgroundColor,ringAlpha:alpha(pseudo.backgroundColor),systemPaint,filter:css.filter};
          }),
        };
      })():{};
      return {
        name,selector,marker,navAttr,connected:root.isConnected,
        same:document.querySelector(selector)===root&&root.querySelector(':scope > .overflow-hidden')===viewport&&
          viewport.firstElementChild===track&&slides.every((node,i)=>track.children[i]===node)&&
          root.querySelector('['+navAttr+'="previous"]')===prev&&root.querySelector('['+navAttr+'="next"]')===next,
        rootRole:root.getAttribute('role'),rootDescription:root.getAttribute('aria-roledescription'),
        rootTag:root.tagName,viewportTag:viewport.tagName,trackTag:track.tagName,viewportRef:viewport.dataset.carouselCallerRef,
        prevTag:prev.tagName,nextTag:next.tagName,prevType:prev.type,nextType:next.type,
        prevDisabled:prev.disabled,nextDisabled:next.disabled,prevLabel:prev.textContent.trim(),nextLabel:next.textContent.trim(),
        clipPath:viewCss.clipPath,corner:viewCss.getPropertyValue('--corner').trim(),...pillShape,...tacticalShape,...compactShape,...dataPanelShape,...energyShape,
        previousFrame:prev.classList.contains('cyber-shape-frame'),nextFrame:next.classList.contains('cyber-shape-frame'),
        ...geometry(row),api:receipt?JSON.parse(receipt):null,
        callerKey:document.getElementById(prefix+'-'+name+'-caller-key')?.textContent,
      };
    }),
  });
  const end=name=>{
    const row=rows.find(sample=>sample.name===name),trace=row?.trace;
    if(!trace)return null;
    trace.recording=false;cancelAnimationFrame(trace.frame);
    return {samples:[...trace.samples],events:[...trace.events]};
  };
  const begin=name=>{
    const row=rows.find(sample=>sample.name===name);
    if(!row)return false;
    end(name);
    const trace={samples:[],events:[],recording:true,frame:0};row.trace=trace;
    const sample=()=>{
      if(!trace.recording)return;
      const point=geometry(row);
      trace.samples.push({x:point.x,after:trace.events.length>0,physical:point.physical});
      if(trace.samples.length<180)trace.frame=requestAnimationFrame(sample);
    };
    sample();
    return true;
  };
  window.__ariseDefaultCarouselObservation={snapshot,begin,end,cleanup:()=>{
    rows.forEach(row=>end(row.name));
    document.removeEventListener('click',record);document.removeEventListener('keydown',record);
  }};
  return true;
}

const close=(a,b,tolerance=1.5)=>Math.abs(a-b)<=tolerance;

export function assertDefaultCarouselSample(row,index,{packed=false,duration}={}){
  const label=row.name+' carousel';
  assert.deepEqual([row.connected,row.same,row.rootTag,row.viewportTag,row.trackTag,row.rootRole,row.rootDescription],
    [true,true,'DIV','DIV','DIV','region','carousel'],label+': stable native viewport, track and region');
  assert.deepEqual([row.prevTag,row.nextTag,row.prevType,row.nextType],['BUTTON','BUTTON','button','button'],label+': native controls');
  assert.ok(row.prevLabel.includes('Previous slide')&&row.nextLabel.includes('Next slide'),label+': actual accessible control labels');
  assert.ok(row.width>0&&row.height>0,label+': visible viewport');
  assert.deepEqual(row.slides.map(slide=>[slide.tag,slide.role,slide.description]),Array.from({length:3},()=>['DIV','group','slide']),label+': actual native slide semantics');
  assert.equal(row.physical,index,label+': actual physical selected slide');
  assert.ok(row.slides[index].visible>=row.width-1.5,label+': selected slide fills viewport '+JSON.stringify(row.slides));
  assert.ok(row.slides.every((slide,i)=>i===index||slide.visible<2),label+': other slide not retained in viewport');
  assert.deepEqual([row.prevDisabled,row.nextDisabled],[index===0,index===2],label+': real native disabled edges');
  if(row.marker==='angular'){
    assert.equal(row.corner,'16px',label+': original 16px clipped viewport token');
    const clip=row.clipPath.replace(/\s+/g,'').replace(/(?<!\d)0px/g,'0%');
    assert.equal(clip,'polygon(16px0%,calc(100%-16px)0%,100%16px,100%calc(100%-16px),calc(100%-16px)100%,16px100%,0%calc(100%-16px),0%16px)',label+': original eight-point clipped viewport');
    assert.deepEqual([row.previousFrame,row.nextFrame],[true,true],label+': actual Angular native Button frames');
  }
  if(row.marker==='pill'){
    assert.equal(row.clipPath,'none',label+': original unclipped rounded viewport');
    assert.ok(Number.isFinite(row.rootRem)&&row.rootRem>0,label+': actual root rem for the viewport radius');
    assert.equal(row.cornerRadii?.length,4,label+': all native viewport corners');
    assert.ok(row.cornerRadii.every(radius=>/^\d+(?:\.\d+)?px$/.test(radius)&&close(parseFloat(radius),1.75*row.rootRem,.05)),
      label+': original 1.75rem Pill native viewport radius');
    assert.equal(row.pillThemedControls?.length,2,label+': both native Pill Buttons have measured paint');
    for(const control of row.pillThemedControls){
      assert.equal(control.visualType,'default',label+': original public Pill default Button type');
      assert.deepEqual(control.utilities,[true,true,true,true],label+': original Pill native Button theme');
      assert.deepEqual(control.borderWidths,['2px','2px','2px','2px'],label+': actual 2px native Pill Button borders');
    }
  }
  if(row.marker==='tactical'){
    assert.deepEqual([row.clipPath,row.corner,row.overflow],['none','16px',['hidden','hidden']],label+': original unclipped viewport and inert corner token');
    assert.ok(row.tacticalEffects==='true'||(!packed&&row.tacticalEffects==='false'),label+': observed existing Tactical HUD Effects state');
    const effectsOn=row.tacticalEffects==='true';
    assert.equal(row.tacticalThemedControls?.length,2,label+': both native Tactical HUD Buttons');
    for(const control of row.tacticalThemedControls){
      assert.equal(control.visualType,'default',label+': original public Tactical HUD default Button type');
      assert.deepEqual(control.utilities,[true,true,true,effectsOn],label+': original Tactical HUD theme and Effects-controlled scanline utility');
      assert.equal(control.brackets,12,label+': both original L-brackets and pips on the native Button');
      if(!row.forced){
        assert.equal(control.renderedBrackets,12,label+': actual normal-color Tactical HUD bracket and pip layers');
        assert.equal(control.scanline,effectsOn,label+': actual Tactical HUD scanline paint follows Effects');
      }
    }
  }
  if(row.marker==='compact'){
    assert.deepEqual([row.clipPath,row.corner,row.overflow],['none','',['hidden','hidden']],label+': original plain Compact viewport');
    assert.deepEqual(row.compactViewportRadii,['0px','0px','0px','0px'],label+': original square native viewport');
    assert.equal(row.compactThemedControls?.length,2,label+': both native Compact Buttons remain');
    for(const control of row.compactThemedControls){
      assert.equal(control.visualType,'default',label+': original public Compact default Button type');
      assert.deepEqual(control.utilities,[true,true,true,true,true,true,true],label+': original Compact mono, color and focus theme');
      assert.deepEqual(control.radii,['0px','0px','0px','0px'],label+': actual native square Compact Buttons');
      assert.deepEqual(control.borderWidths,['1px','1px','1px','1px'],label+': actual 1px native Compact Button border');
    }
    if(packed)assert.equal(row.compactCallerTrack,true,label+': outer ref with inner caller class, attributes and style');
  }
  if(row.marker==='data-panel'){
    assert.deepEqual([row.clipPath,row.corner,row.dataPanelOverflow],['none','16px',['hidden','hidden']],
      label+': original unclipped Data Panel viewport and corner token');
    assert.deepEqual(row.dataPanelViewportRadii,['0px','0px','0px','0px'],label+': original square Data Panel viewport');
    assert.equal(row.dataPanelThemedControls?.length,2,label+': both native Data Panel Buttons');
    for(const control of row.dataPanelThemedControls){
      assert.equal(control.visualType,'default',label+': original public Data Panel default Button type');
      assert.deepEqual(control.utilities,[true,true,true,true,true,true,true],label+': original Data Panel mono, color and focus theme');
      assert.deepEqual(control.radii,['0px','0px','0px','0px'],label+': actual native square Data Panel Buttons');
      assert.deepEqual(control.borderWidths,['1px','1px','1px','1px'],label+': actual 1px native Data Panel Button border');
    }
    if(packed)assert.equal(row.dataPanelCallerTrack,true,label+': original outer ref with inner caller class, attributes and style');
  }
  if(row.marker==='energy')assertEnergyShieldCarouselShape(row,packed);
  if(packed){
    if(row.marker==='tactical'){
      assert.deepEqual([row.viewportRef,row.trackRef,row.tacticalCallerTrack],[undefined,'DIV',true],
        label+': caller ref, attributes and style stay on the original inner track, not the Embla viewport');
    } else {
      assert.equal(row.viewportRef,'DIV',label+': caller actual outer viewport callback ref');
    }
    assert.deepEqual([row.api?.viewport,row.api?.track,row.api?.root,row.api?.rootTag,row.api?.count],
      [true,true,true,'DIV',3],label+': actual setApi identity and root object ref');
    assert.deepEqual([row.api.selected,row.api.prev,row.api.next],[index,index>0,index<2],label+': physical/API selection agrees');
    if(duration!==undefined)assert.equal(row.api.duration,duration,label+': actual Embla owner motion duration');
  }
}

export function assertDefaultCarouselMovement(before,after,receipt,{immediate,type,nav=null,key=null,root=false}){
  const label=after.name+' carousel';
  assert.equal(receipt.events.length,1,label+': one actual native activation');
  const event=receipt.events[0];
  assert.deepEqual([event.type,event.nav,event.key,event.root,event.trusted],[type,nav,key,root,true],label+': trusted expected control');
  if(type==='keydown')assert.equal(event.prevented,true,label+': owned navigation key');
  assert.ok(Math.abs(after.x-before.x)>before.width*.6,label+': actual slide travelled');
  assert.ok((after.physical-before.physical)*(after.x-before.x)<0,label+': physical LTR direction matches selected snap');
  const low=Math.min(before.x,after.x),high=Math.max(before.x,after.x);
  const frames=receipt.samples.filter(sample=>sample.after);
  assert.ok(frames.length>=1,label+': rendered frames observed after actual input');
  assert.ok(close(frames.at(-1).x,after.x),label+': actual frame ends at selected geometry');
  if(immediate)assert.ok(frames.every(sample=>close(sample.x,after.x)),label+': no intermediate physical motion after native preference jump');
  else assert.ok(frames.some(sample=>sample.x>low+2&&sample.x<high-2),label+': normal real intermediate physical slide movement');
}

export function assertNoCarouselMovement(before,after,receipt,{key,target,root=false}){
  assert.equal(receipt.events.length,1,'one actual caller-owned key');
  assert.deepEqual([receipt.events[0].type,receipt.events[0].key,receipt.events[0].target,receipt.events[0].root,
    receipt.events[0].trusted,receipt.events[0].prevented],['keydown',key,target,root,true,false],'caller key remains unprevented');
  assert.equal(before.physical,after.physical,'caller key does not select another slide');
  assert.ok(close(before.x,after.x)&&receipt.samples.every(sample=>close(sample.x,before.x)),'caller key leaves real track unchanged');
}

function motionWatch(evaluate,cases){
  const snapshot=()=>evaluate('window.__ariseDefaultCarouselObservation.snapshot()');
  return {
    install:()=>evaluate('('+installDefaultCarouselObservation.toString()+')('+JSON.stringify(cases)+')'),
    snapshot,
    read:async name=>{const state=await snapshot(),row=state?.rows.find(value=>value.name===name);assert.ok(row,name+': actual native carousel');return row;},
    begin:name=>evaluate('window.__ariseDefaultCarouselObservation.begin('+JSON.stringify(name)+')'),
    end:name=>evaluate('window.__ariseDefaultCarouselObservation.end('+JSON.stringify(name)+')'),
    cleanup:()=>evaluate('(()=>{window.__ariseDefaultCarouselObservation?.cleanup();delete window.__ariseDefaultCarouselObservation;})()'),
  };
}

async function waitAt({watch,name,index,poll,settle,health,packed=false,duration}){
  const result=await poll('actual native Carousel geometry '+name+' snap '+index,async()=>{
    const first=await watch.read(name);
    if(first.physical!==index||first.slides[index].visible<first.width-1.5||first.prevDisabled!==(index===0)||
      first.nextDisabled!==(index===2))return null;
    if(packed&&(first.api?.selected!==index||(duration!==undefined&&first.api?.duration!==duration)))return null;
    await settle();
    const second=await watch.read(name);
    if(!close(first.x,second.x,.3))return null;
    assertDefaultCarouselSample(second,index,{packed,duration});return second;
  },health);
  return result;
}

async function move({watch,name,click,key,poll,settle,health,packed=false,duration,index,nav=null,keyName=null,root=false,immediate}){
  const before=await watch.read(name);
  assertDefaultCarouselSample(before,before.physical,{packed,duration});
  assert.equal(await watch.begin(name),true,'passive physical motion frames started');
  if(keyName)await key(keyName,keyName,keyName==='ArrowLeft'?37:39);
  else await click(before.selector+' ['+before.navAttr+'="'+nav+'"]');
  const after=await waitAt({watch,name,index,poll,settle,health,packed,duration});
  const receipt=await watch.end(name);
  assertDefaultCarouselMovement(before,after,receipt,{immediate,type:keyName?'keydown':'click',nav,key:keyName,root});
  return after;
}

function mediaMode(state,forced,reduced){assert.deepEqual([state.forced,state.reduced],[forced,reduced],'real display preferences');}

// Move trusted keyboard focus between adjacent enabled native Energy buttons.
// These calls do not install focus, attributes or replacement geometry.
async function energyKeyboardFocus({send,evaluate,settle},from,to,shift){
  assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(from)+')'),true,'native Energy Button owns focus before Tab');
  const modifiers=shift?8:0;
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9,modifiers});
  await settle();
  assert.equal(await evaluate('(()=>{const button=document.querySelector('+JSON.stringify(to)+');return document.activeElement===button&&button.matches(":focus-visible");})()'),true,'actual Energy Shield trusted keyboard focus');
}


function readEnergyShieldGalleryNavFit(rootSelector) {
  const root=document.querySelector(rootSelector);
  if(!root)return null;
  const rect=el=>{const {left,top,right,bottom}=el.getBoundingClientRect();return [left,top,right,bottom];};
  let clip=root.parentElement;
  while(clip){
    const style=getComputedStyle(clip);
    if(style.overflowX==='hidden'&&style.overflowY==='hidden')break;
    clip=clip.parentElement;
  }
  return {width:innerWidth,frame:clip&&rect(clip),root:rect(root),controls:['previous','next'].map(direction=>{
    const node=root.querySelector('[data-arise-energy-carousel-nav="'+direction+'"]');
    return node&&{direction,tag:node.tagName,position:getComputedStyle(node).position,box:rect(node)};
  })};
}

async function assertEnergyShieldGalleryNavFit(evaluate,rootSelector,width){
  const fit=await evaluate('('+readEnergyShieldGalleryNavFit.toString()+')('+JSON.stringify(rootSelector)+')');
  assert.ok(fit?.frame,'Energy Shield gallery retains its actual clipping frame');
  assert.equal(fit.width,width,'actual Energy Shield gallery viewport width');
  assert.deepEqual(fit.controls.map(x=>x&&[x.direction,x.tag,x.position]),[
    ['previous','BUTTON',width===320?'static':'absolute'],
    ['next','BUTTON',width===320?'static':'absolute'],
  ],'original native Energy Shield navigation placement');
  const [left,top,right,bottom]=fit.frame;
  for(const {direction,box:[l,t,r,b]} of fit.controls){
    assert.ok(l>=left&&t>=top&&r<=right&&b<=bottom&&l>=0&&r<=width&&l<r&&t<b,
      'actual '+width+'px Energy Shield '+direction+' control is not clipped '+JSON.stringify(fit));
  }
  const [previous,next]=fit.controls.map(x=>x.box);
  if(width===320)assert.ok(previous[1]===next[1]&&previous[2]<next[0],'original narrow Energy Shield controls share one flow row');
  else assert.ok(previous[2]<fit.root[0]&&next[0]>fit.root[2],'original wide Energy Shield controls flank the native viewport');
  console.log('PASS: actual '+width+'px Energy Shield gallery keeps both native controls inside the clipping frame');
}


// Preserve the actual strict result. An additional, diagnostic-only replay
// starts only after that exact error has already left the original path.
export async function compareEnergyShieldAfterOriginalFailure(run,{evaluate,viewport,reload,now=()=>Date.now(),installedPositionExperiment=false}){
  let original;
  try {return await run({originalRestoreError:error=>{original=error;}});}
  catch(error){
    if(original&&original===error){
      const report=line=>{try {console.error(line);} catch { /* never replace the original error */ }};
      try {
        const deadline=now()+30_000;
        const check=()=>assert.ok(now()<deadline,'fresh Energy Shield comparison replay budget elapsed');
        const fresh=async(method,outerClip)=>{
          check();const previousOrigin=await evaluate('performance.timeOrigin');
          await viewport(1440);check();
          if(reload)await reload(previousOrigin,check);
          check();
          return run({fresh:{method,previousOrigin,check,...(outerClip?{outerClip,...(installedPositionExperiment?{positionExperiment:true}:{})}:{})}});
        };
        // The first fresh transparent capture is explicitly the matched
        // no-op insertion control; visibility stays untouched. The live
        // strict transparent capture above is never changed or retried.
        const transparent=await fresh('transparent','control'),visibility=await fresh('visibility');
        const pair=describeEnergyShieldFreshPair(transparent,visibility);
        report('Energy Shield fresh independent paint comparison: '+JSON.stringify({...pair,
          outerClipArms:{transparent:installedPositionExperiment?'matched-no-op-outer-and-stock-position-control':'matched-no-op-control',visibility:'untouched'}}));
        const eligible=transparent.outerClip?.mode==='control'&&(!installedPositionExperiment||!!transparent.outerClip.position)&&
          pair.compared&&pair.quietMatches&&
          Object.values(pair.masks).every(arm=>!arm.exactRestore&&
            arm.oracleError==='actual Energy Shield natural ring restores pixel-for-pixel'&&
            arm.restorationEvidence.contour.initial.pass&&arm.restorationEvidence.contour.restored.pass);
        if(eligible){
          try{
            check();const treatment=await fresh('transparent','treatment');check();
            report('Energy Shield single-outer clip experiment: '+JSON.stringify(describeEnergyShieldOuterClipExperiment(transparent,visibility,treatment,installedPositionExperiment)));
          }catch(diagnostic){
            report('Energy Shield single-outer clip experiment unavailable: '+String(diagnostic.message??diagnostic).split('\n',1)[0].slice(0,320));
          }
        }else report('Energy Shield single-outer clip experiment inconclusive: matched control did not reproduce the exact untreated failure with equivalent geometry and quiet backing');
      } catch(diagnostic){
        report('Energy Shield fresh independent paint comparison unavailable: '+String(diagnostic.message??diagnostic).split('\n',1)[0].slice(0,320));
      }
    }
    throw error;
  }
}

function energyShieldReplayPoll(poll,fresh){
  return fresh?(label,read,health)=>poll(label,()=>{fresh.check();return read();},()=>{
    fresh.check();health?.();
  }):poll;
}

// These two narrow sites wrap the original strict paint oracle only.
// Node appends the actual/expected diff to the restoration assertion message.
export async function energyShieldNarrowOriginal(options,record){
  try {await assertEnergyShieldPointedOutline(options);}
  catch(error){
    if(!options.focused&&error instanceof assert.AssertionError&&error.code==='ERR_ASSERTION'&&
      error.operator==='deepStrictEqual'&&error.message.split('\n',1)[0]==='actual Energy Shield natural ring restores pixel-for-pixel')record?.(error);
    throw error;
  }
}

async function assertGalleryCarouselMotion({send,evaluate,click,poll,settle,setMedia,visit,viewport},{family,marker,fresh,originalRestoreError}){
  const rootSelector='[data-showcase-family="'+family+'"] [data-arise-'+marker+'-carousel-root]';
  const navAttr='data-arise-'+marker+'-carousel-nav';
  const watch=motionWatch(evaluate,[{name:'gallery',selector:rootSelector,marker}]);
  const key=async(name,code,native)=>{
    const params={key:name,code,windowsVirtualKeyCode:native,nativeVirtualKeyCode:native};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...params});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
  };
  const shared={watch,name:'gallery',click,key,poll:energyShieldReplayPoll(poll,fresh),settle};
  let failure;
  try {
    await setMedia(false,false);
    await visit('/ui/carousel','!!document.querySelector('+JSON.stringify(rootSelector+' ['+navAttr+'="next"]:not(:disabled)')+')');
    fresh?.check();
    assert.equal(await watch.install(),true,'actual '+family+' gallery native viewport and controls');
    mediaMode(await watch.snapshot(),false,false);
    const wide=await waitAt({...shared,index:0});
    if(marker==='energy'){
      const effects='.arise-docs-showcase-controls button[aria-label="Effects"]';
      assert.equal(wide.energyEffects,'false','actual Energy Shield gallery starts with Effects off');
      if(!fresh)await assertEnergyShieldPointedOutline({send,evaluate,settle,selector:rootSelector+' ['+navAttr+'="next"]',focused:false});
      await click(effects);
      assert.equal((await waitAt({...shared,index:0})).energyEffects,'true','trusted Energy Shield Effects enables original plasma glow');
      await click(effects);
      assert.equal((await waitAt({...shared,index:0})).energyEffects,'false','trusted Energy Shield Effects restores original quiet ring');
    }
    if(marker==='tactical'){
      const effects='.arise-docs-showcase-controls button[aria-label="Effects"]';
      assert.equal(wide.tacticalEffects,'false','actual gallery starts with Tactical HUD scanlines off');
      await click(effects);
      assert.equal((await waitAt({...shared,index:0})).tacticalEffects,'true','trusted gallery Effects enables the original native scanlines');
      await click(effects);
      assert.equal((await waitAt({...shared,index:0})).tacticalEffects,'false','original native scanlines switch off without changing the selected slide');
    }
    await move({...shared,index:1,nav:'next',immediate:false});
    await move({...shared,index:0,nav:'next',keyName:'ArrowLeft',immediate:false});
    await setMedia(false,true);mediaMode(await watch.snapshot(),false,true);
    await waitAt({...shared,index:0});
    await move({...shared,index:1,nav:'next',immediate:true});
    await setMedia(true,false);mediaMode(await watch.snapshot(),true,false);
    await waitAt({...shared,index:1});
    if(marker==='energy'){
      const previous=rootSelector+' ['+navAttr+'="previous"]',next=rootSelector+' ['+navAttr+'="next"]';
      await assertEnergyShieldGalleryNavFit(evaluate,rootSelector,1440);
      await energyKeyboardFocus({send,evaluate,settle},next,previous,true);
      if(!fresh)await assertEnergyShieldPointedOutline({send,evaluate,settle,selector:previous,focused:true});
    }
    await move({...shared,index:2,nav:'next',immediate:true});
    await setMedia(false,false);
    await viewport(320);
    const narrow=await waitAt({...shared,index:2});
    assert.ok(narrow.width<wide.width,'actual narrower '+family+' gallery viewport');
    assert.deepEqual(await evaluate(`(()=>{
      const root=document.querySelector(${JSON.stringify(rootSelector)});
      return ['previous','next'].map(name=>{
        const control=root?.querySelector('['+${JSON.stringify(navAttr)}+'="'+name+'"]');
        return control&&[control.tagName,getComputedStyle(control).position,root.contains(control)];
      });
    })()`),[['BUTTON','static',true],['BUTTON','static',true]],'narrow '+family+' gallery keeps both real controls in preview flow');
    if(marker==='energy'){
      await assertEnergyShieldGalleryNavFit(evaluate,rootSelector,320);
      const selector=rootSelector+' ['+navAttr+'="previous"]';
      const focused=await evaluate('(()=>{const b=document.querySelector('+JSON.stringify(selector)+');return document.activeElement===b&&b.matches(":focus-visible");})()');
      if(fresh)return await captureEnergyShieldFreshCycle({send,evaluate,settle,selector,focused,...fresh});
      await energyShieldNarrowOriginal({send,evaluate,settle,selector,focused,diagnoseVisibilityRestoration:true},originalRestoreError);
    }
    try {
      await move({...shared,index:1,nav:'previous',immediate:false});
    } catch (error) {
      // Retain the original trusted center-hit assertion and make a real hit
      // failure actionable: identify the hit element and exact clipping stack.
      try {
        const point=await evaluate(`(()=>{
          const root=document.querySelector(${JSON.stringify(rootSelector)});
          const button=root?.querySelector(${JSON.stringify('['+navAttr+'="previous"]')});
          if(!button)return null;
          const rect=element=>{const r=element.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
          const [l,t,r,b]=rect(button),x=(l+r)/2,y=(t+b)/2;
          const hit=document.elementFromPoint(x,y);
          const describe=node=>node?{tag:node.tagName,id:node.id,className:node.getAttribute('class'),
            box:rect(node),position:getComputedStyle(node).position}:null;
          const clips=[];
          for(let current=button.parentElement;current;current=current.parentElement){
            const css=getComputedStyle(current);
            if(css.overflowX!=='visible'||css.overflowY!=='visible')clips.push({...describe(current),overflow:[css.overflowX,css.overflowY]});
          }
          return {x,y,button:describe(button),root:describe(root),hit:describe(hit),clips,
            viewport:[innerWidth,innerHeight,document.documentElement.clientWidth,document.documentElement.scrollWidth],
            scroll:[scrollX,scrollY],hitInside:!!hit&&button.contains(hit)};
        })()`);
        console.error(family+' Carousel native narrow navigation witness:',JSON.stringify(point));
      } catch (diagnostic) {
        console.error(family+' Carousel narrow diagnostic failed:',diagnostic);
      }
      throw error;
    }
  } catch(error){failure=error;throw error;}
  finally{
    try{await watch.cleanup();await viewport(1440);await setMedia(false,false);}
    catch(cleanup){if(failure)console.error('Default Carousel witness cleanup:',cleanup);else throw cleanup;}
  }
}

export function assertGalleryDefaultCarouselMotion(args){
  return assertGalleryCarouselMotion(args,{family:'default',marker:'default'});
}

export function assertGalleryAngularCarouselMotion(args){
  return assertGalleryCarouselMotion(args,{family:'angular-corner',marker:'angular'});
}

export function assertGalleryPillCarouselMotion(args){
  return assertGalleryCarouselMotion(args,{family:'pill',marker:'pill'});
}

export function assertGalleryDataPanelCarouselMotion(args){
  return assertGalleryCarouselMotion(args,{family:'data-panel',marker:'data-panel'});
}

export function assertGalleryTacticalCarouselMotion(args){
  return assertGalleryCarouselMotion(args,{family:'tactical-hud',marker:'tactical'});
}

export function assertGalleryCompactCarouselMotion(args){
  return assertGalleryCarouselMotion(args,{family:'compact',marker:'compact'});
}

export function assertGalleryEnergyShieldCarouselMotion(args){
  return compareEnergyShieldAfterOriginalFailure(mode=>assertGalleryCarouselMotion(args,{family:'energy-shield',marker:'energy',...mode}),args);
}

async function assertPackedCarouselMotion({send,evaluate,click,key,poll,settle,health,viewport},{marker,prefix,fresh,originalRestoreError}){
  const id=suffix=>prefix+'-'+suffix;
  const refHost=marker==='tactical'?'inner track':'outer viewport';
  const watch=motionWatch(evaluate,['normal','static'].map(name=>({name,selector:'#'+id(name+'-root'),marker,prefix})));
  const media=async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[
      {name:'forced-colors',value:forced?'active':'none'},
      {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
    ]});await settle();mediaMode(await watch.snapshot(),forced,reduced);
  };
  const checkedPoll=energyShieldReplayPoll(poll,fresh);
  const shared={watch,click,key,poll:checkedPoll,settle,health,packed:true};
  let failure;
  try{
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'none'},{name:'prefers-reduced-motion',value:'no-preference'}]});
    await checkedPoll('actual packed '+marker+' native Carousels',watch.install,health);
    await waitAt({...shared,name:'normal',index:1,duration:35});
    await waitAt({...shared,name:'static',index:0,duration:35});
    assert.equal((await watch.snapshot()).refCount,'1:0','actual React19 '+refHost+' callback attached once');
    if(marker==='energy'){
      const selector='#'+id('normal-next');
      if(!fresh)await assertEnergyShieldPointedOutline({send,evaluate,settle,selector,focused:false});
      await click('#'+id('effects'));
      assert.equal((await waitAt({...shared,name:'normal',index:1,duration:35})).energyEffects,'true','actual Energy Shield native plasma toggle');
      await click('#'+id('effects'));
      assert.equal((await waitAt({...shared,name:'normal',index:1,duration:35})).energyEffects,'false','actual Energy Shield native plasma restored');
    }
    // The actual editable slide stays selected and its native caret moves.
    await click('#'+id('normal-input'));
    await key('End','End',35);
    const caret=()=>evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id('normal-input'))+');return {active:document.activeElement===e,position:e.selectionStart,length:e.value.length};})()');
    const inputBefore=await caret();assert.equal(inputBefore.active,true);assert.equal(inputBefore.position,inputBefore.length);
    const before=await watch.read('normal');
    assertDefaultCarouselSample(before,1,{packed:true,duration:35});
    await watch.begin('normal');
    await key('ArrowLeft','ArrowLeft',37);
    await settle();
    const inputAfter=await caret(),after=await watch.read('normal'),inputTrace=await watch.end('normal');
    assert.deepEqual(inputAfter,{active:true,position:inputBefore.length-1,length:inputBefore.length},'native editable slide caret');
    assertNoCarouselMovement(before,after,inputTrace,{key:'ArrowLeft',target:id('normal-input')});

    await click('#'+id('normal-before'));await key('Tab','Tab',9);
    const rootFocus=await watch.snapshot();
    assert.deepEqual([rootFocus.focus,rootFocus.focusVisible],[id('normal-root'),true],'actual native keyboard root focus');
    await move({...shared,name:'normal',index:0,duration:35,keyName:'ArrowLeft',root:true,immediate:false});
    await move({...shared,name:'normal',index:1,duration:35,nav:'next',immediate:false});
    await move({...shared,name:'normal',index:2,duration:35,nav:'next',keyName:'ArrowRight',immediate:false});
    await media(false,true);
    await waitAt({...shared,name:'normal',index:2,duration:0});
    await move({...shared,name:'normal',index:1,duration:0,nav:'previous',immediate:true});
    await media(true,false);
    await waitAt({...shared,name:'normal',index:1,duration:0});
    if(marker==='energy'){
      const previous='#'+id('normal-previous'),next='#'+id('normal-next');
      await energyKeyboardFocus({send,evaluate,settle},previous,next,false);
      if(!fresh)await assertEnergyShieldPointedOutline({send,evaluate,settle,selector:next,focused:true});
    }
    await move({...shared,name:'normal',index:0,duration:0,nav:'previous',immediate:true});
    await media(false,false);
    await waitAt({...shared,name:'normal',index:0,duration:35});
    await move({...shared,name:'normal',index:1,duration:35,nav:'next',immediate:false});

    const beforeToggle=await watch.read('normal');
    assert.equal(beforeToggle.api.align,'start','active caller width breakpoint retained');
    assert.equal(beforeToggle.api.sameApi,true,'exact original caller API');
    const assertOriginalOwner=async()=>{
      const current=await watch.read('normal');
      assert.deepEqual([current.same,current.api.sameApi,current.api.reInits,current.api.duration,current.api.align],
        [true,true,beforeToggle.api.reInits,35,'start'],'live prop retains native host, caller API, options and no reInit');
    };
    const setAnimated=async animated=>{
      await click('#'+id('toggle'));
      await checkedPoll('live mounted Carousel motion prop',async()=>
        await evaluate('document.getElementById('+JSON.stringify(id('toggle'))+').getAttribute("aria-pressed")')===String(!animated),health);
      await settle();
    };
    await setAnimated(false);
    await waitAt({...shared,name:'normal',index:1,duration:35});
    await assertOriginalOwner();
    await move({...shared,name:'normal',index:2,duration:35,nav:'next',immediate:true});
    await setAnimated(true);
    await waitAt({...shared,name:'normal',index:2,duration:35});
    await assertOriginalOwner();
    await move({...shared,name:'normal',index:1,duration:35,nav:'previous',immediate:false});
    await assertOriginalOwner();

    await move({...shared,name:'static',index:1,duration:35,nav:'next',immediate:true});
    await click('#'+id('static-before'));await key('Tab','Tab',9);
    assert.equal((await watch.snapshot()).focus,id('static-root'));
    const staticBefore=await watch.read('static');
    await watch.begin('static');await key('ArrowRight','ArrowRight',39);await settle();
    const staticAfter=await watch.read('static'),callerTrace=await watch.end('static');
    assert.equal(staticAfter.callerKey,'ArrowRight','caller root onKeyDown override retains native priority');
    assertNoCarouselMovement(staticBefore,staticAfter,callerTrace,{key:'ArrowRight',target:id('static-root'),root:true});
    assertDefaultCarouselSample(staticAfter,1,{packed:true,duration:35});

    await click('#'+id('unmount'));await settle();
    const disconnected=await watch.snapshot();
    assert.equal(disconnected.rows.find(row=>row.name==='normal').connected,false,'actual viewport/root unmounted');
    assert.equal(disconnected.refCount,'1:1','React19 actual native '+refHost+' forwarded callback cleanup once');
    if(marker==='data-panel'){
      const priorWidth=await evaluate('innerWidth');
      assert.equal(priorWidth,1440,'actual wide Data Panel consumer viewport');
      const wide=await watch.read('static');
      try {
        await viewport(320);
        const narrow=await waitAt({...shared,name:'static',index:1,duration:35});
        assert.ok(narrow.width<wide.width,'actual narrower Data Panel consumer viewport');
        await move({...shared,name:'static',index:0,duration:35,nav:'previous',immediate:true});
        await viewport(768);
        const populated=await waitAt({...shared,name:'static',index:0,duration:35});
        assert.ok(populated.width>narrow.width,'actual populated 768px Data Panel consumer viewport');
        assert.equal(populated.api.align,'center','actual caller breakpoint restores base alignment below 800px');
        await move({...shared,name:'static',index:1,duration:35,nav:'next',immediate:true});
      } finally {
        await viewport(priorWidth);
      }
    }
    if(marker==='tactical'||marker==='compact'||marker==='energy'){
      const priorWidth=await evaluate('innerWidth');
      if(marker==='energy')assert.equal(priorWidth,1440,'actual wide Energy Shield consumer viewport');
      const wide=await watch.read('static');
      try {
        await viewport(320);
        const narrow=await waitAt({...shared,name:'static',index:1,duration:35});
        assert.ok(narrow.width<wide.width,'actual narrower '+marker+' consumer viewport');
        if(marker==='energy'){
          const selector='#'+id('static-previous');
          const focused=await evaluate('(()=>{const b=document.querySelector('+JSON.stringify(selector)+');return document.activeElement===b&&b.matches(":focus-visible");})()');
          if(fresh)return await captureEnergyShieldFreshCycle({send,evaluate,settle,selector,focused,...fresh});
          await energyShieldNarrowOriginal({send,evaluate,settle,selector,focused,diagnoseNarrowRestoration:true,diagnoseVisibilityRestoration:true},originalRestoreError);
        }
        await move({...shared,name:'static',index:0,duration:35,nav:'previous',immediate:true});
        if(marker==='energy'){
          await viewport(768);
          const populated=await waitAt({...shared,name:'static',index:0,duration:35});
          assert.ok(populated.width>narrow.width,'actual populated 768px Energy Shield viewport');
          assert.equal(populated.api.align,'center','Energy Shield caller breakpoint restores base alignment below 800px');
          await move({...shared,name:'static',index:1,duration:35,nav:'next',immediate:true});
        }
      } finally {
        await viewport(priorWidth);
      }
    }
  }catch(error){failure=error;throw error;}
  finally{
    try{await watch.cleanup();await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'none'},{name:'prefers-reduced-motion',value:'no-preference'}]});await settle();}
    catch(cleanup){if(failure)console.error('Default Carousel witness cleanup:',cleanup);else throw cleanup;}
  }
}

export function assertPackedDefaultCarouselMotion(args){
  return assertPackedCarouselMotion(args,{marker:'default',prefix:'carousel-motion'});
}

export function assertPackedAngularCarouselMotion(args){
  return assertPackedCarouselMotion(args,{marker:'angular',prefix:'carousel-angular-motion'});
}

export function assertPackedPillCarouselMotion(args){
  return assertPackedCarouselMotion(args,{marker:'pill',prefix:'carousel-pill-motion'});
}

export function assertPackedDataPanelCarouselMotion(args){
  return assertPackedCarouselMotion(args,{marker:'data-panel',prefix:'carousel-data-panel-motion'});
}

export function assertPackedTacticalCarouselMotion(args){
  return assertPackedCarouselMotion(args,{marker:'tactical',prefix:'carousel-tactical-motion'});
}

export function assertPackedCompactCarouselMotion(args){
  return assertPackedCarouselMotion(args,{marker:'compact',prefix:'carousel-compact-motion'});
}

export function assertPackedEnergyShieldCarouselMotion(args){
  const config={marker:'energy',prefix:'carousel-energy-motion'};
  if(!args.reloadEnergyComparison)return assertPackedCarouselMotion(args,config);
  return compareEnergyShieldAfterOriginalFailure(mode=>assertPackedCarouselMotion(args,{...config,...mode}),{...args,reload:args.reloadEnergyComparison,installedPositionExperiment:true});
}
