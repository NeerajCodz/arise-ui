import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector = '[data-showcase-family="default"] button[data-type="solid"]';
const phases = { rest:[false,false,0], hover:[true,false,1], pressed:[true,true,2] };

function desktopPointerModeSnapshot() {
  return {
    hover:matchMedia('(hover: hover)').matches,
    fine:matchMedia('(pointer: fine)').matches,
    anyHover:matchMedia('(any-hover: hover)').matches,
    anyFine:matchMedia('(any-pointer: fine)').matches,
  };
}

export function assertDesktopPointerMode(media) {
  assert.deepEqual(media, {hover:true,fine:true,anyHover:true,anyFine:true},
    'Default solid desktop pointer capabilities: ' + JSON.stringify(media));
}

export function solidButtonFailureSnapshot(media, state, readIssue) {
  const scalar = (value, max=160) => typeof value === 'string' ? value.slice(0,max) :
    typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) ? value : null;
  const fields = (source, keys) => Object.fromEntries(keys.map(key=>[key,scalar(source?.[key])]));
  // One last actual sample, not a history of retry results. Cap CSS strings
  // and animation count so a failure remains useful and bounded in CI logs.
  const last = state ? {
    ...fields(state,['type','variant','visible','disabled','hover','active','hit','hitTag','hitFamily',
      'forced','reduced','transition','transitioning','animationCount','ink','fill','inkToken','fillToken',
      'opacity','filter','image','ancestorsOpaque']),
    point:state.point ? fields(state.point,['x','y']) : null,
    edge:scalar(state.edge,256), shadow:scalar(state.shadow,256),
    animations:Array.isArray(state.animations) ? state.animations.slice(0,4).map(animation=>
      fields(animation,['playState','pending','property','time'])) : [],
  } : null;
  return {media:fields(media,['hover','fine','anyHover','anyFine']),last,readIssue:scalar(readIssue,256)};
}


function hexRgb(value, label) {
  assert.match(value, /^#[0-9a-f]{6}$/i, label + ': opaque scoped token required');
  return [1,3,5].map(i => parseInt(value.slice(i,i+2),16));
}

function computedRgb(value, label) {
  // These scoped tokens are concrete six-digit sRGB hex values. Chromium
  // serializes their computed paint as integer RGB; refuse translucent or
  // unknown color spaces instead of claiming backdrop-free contrast.
  const match = /^(?:rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)|rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*1(?:\.0+)?\s*\)|rgb\(\s*(\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*1(?:\.0+)?)?\s*\))$/.exec(value);
  assert.ok(match, label + ': opaque computed RGB required: ' + value);
  const rgb = match.slice(1).filter(channel => channel !== undefined).map(Number);
  assert.ok(rgb.length===3 && rgb.every(channel => channel >= 0 && channel <= 255), label + ': invalid RGB paint');
  return rgb;
}

export function assertSolidButtonPaint(state, variant, phase) {
  const label = 'Default solid ' + variant + ' ' + phase;
  assert.ok(state && phases[phase], label + ': missing witness');
  const [hover,active,width] = phases[phase];
  assert.equal(state.type,'solid',label + ': wrong visual type');
  assert.equal(state.variant,variant,label + ': wrong semantic variant');
  assert.equal(state.visible,true,label + ': missing visible native button');
  assert.equal(state.disabled,false,label + ': disabled');
  assert.deepEqual([state.hover,state.active],[hover,active],label + ': incorrect real pointer state');
  if(hover || active) assert.equal(state.hit,true,label + ': dispatched pointer no longer hits the actual Button');
  assert.deepEqual([state.forced,state.reduced],[false,false],label + ': unexpected media');
  assert.equal(state.opacity,1,label + ': whole-control opacity');
  assert.equal(state.filter,'none',label + ': whole-control filter');
  assert.equal(state.image,'none',label + ': unexpected image over fill');
  assert.equal(state.ancestorsOpaque,true,label + ': ancestor paint obscures computed contrast');
  assert.equal(state.transition,'box-shadow',label + ': paint pair must not interpolate');
  assert.equal(state.transitioning,false,label + ': feedback transition has not settled');
  const ink = computedRgb(state.ink,label), fill = computedRgb(state.fill,label);
  assert.deepEqual(ink,hexRgb(state.inkToken,label),label + ': wrong semantic ink');
  assert.deepEqual(fill,hexRgb(state.fillToken,label),label + ': wrong semantic fill');
  const contrast = relativePixelContrast(ink,fill);
  assert.ok(contrast >= 4.5,label + ': computed contrast ' + contrast.toFixed(2) + ':1 below 4.5:1');
  if(width) {
    assert.match(state.edge,new RegExp('^inset (?:0(?:px)?\\s+){3}' + width + 'px(?:\\s|$)','i'),label + ': wrong feedback edge');
    assert.match(state.shadow,/\binset\b/i,label + ': feedback shadow missing from computed paint');
  } else {
    assert.doesNotMatch(state.shadow,/\binset\b/i,label + ': unexpectedly active feedback');
  }
  return contrast;
}

function selectControl(label, value) {
  const controls = [...document.querySelectorAll('.arise-docs-showcase-controls label')]
    .filter(node => node.textContent.trim() === label).map(node => node.control);
  const control = controls[0];
  if (controls.length !== 1 || !(control instanceof HTMLSelectElement))
    throw Error('Missing real Button showcase ' + label + ' control');
  if (value !== undefined) {
    if (control.disabled || ![...control.options].some(option => option.value === value))
      throw Error('Missing Button showcase ' + label + ' option: ' + value);
    if (control.value !== value) {
      control.value = value;
      control.dispatchEvent(new Event('change',{bubbles:true}));
    }
  }
  return control.value;
}

function paintSnapshot(selector, point) {
  const hosts = document.querySelectorAll(selector), host = hosts[0];
  if(hosts.length!==1 || !(host instanceof HTMLButtonElement)) return null;
  const style = getComputedStyle(host), r=host.getBoundingClientRect();
  const target = point && document.elementFromPoint(point.x,point.y);
  const animations = host.getAnimations();
  let ancestorsOpaque = true;
  for(let el=host.parentElement; el; el=el.parentElement) {
    const parent = getComputedStyle(el);
    ancestorsOpaque &&= Number(parent.opacity) === 1 && parent.filter === 'none';
  }
  return {
    type:host.dataset.type, variant:host.dataset.variant,
    visible:r.width>0 && r.height>0 && style.display!=='none' && style.visibility==='visible',
    disabled:host.disabled, hover:host.matches(':hover'), active:host.matches(':active'),
    point, hit:Boolean(target && host.contains(target)), hitTag:target?.tagName ?? null,
    hitFamily:target?.closest('[data-showcase-family]')?.dataset.showcaseFamily ?? null,
    forced:matchMedia('(forced-colors: active)').matches, reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    ink:style.color, fill:style.backgroundColor,
    inkToken:style.getPropertyValue('--df-accent-foreground').trim(), fillToken:style.getPropertyValue('--df-accent').trim(),
    opacity:Number(style.opacity), filter:style.filter, image:style.backgroundImage, ancestorsOpaque,
    transition:style.transitionProperty,
    transitioning:animations.some(animation => animation.pending || animation.playState==='running'),
    animationCount:animations.length,
    animations:animations.slice(0,4).map(animation=>({
      playState:animation.playState, pending:animation.pending, property:animation.transitionProperty,
      time:typeof animation.currentTime==='number' ? animation.currentTime : null,
    })),
    edge:style.getPropertyValue('--tw-shadow').trim(), shadow:style.boxShadow,
  };
}

export async function assertDefaultSolidButtonInk({ evaluate, send, poll, settle }) {
  const choose = (label,value) => evaluate('('+selectControl.toString()+')('+JSON.stringify(label)+','+JSON.stringify(value)+')');
  const media = await evaluate('('+desktopPointerModeSnapshot.toString()+')()');
  assertDesktopPointerMode(media);
  console.log('PASS: Default solid desktop pointer capabilities ' + JSON.stringify(media));
  let lastPointer=null, lastSnapshot=null, readIssue=null;
  const read = async() => {
    try {
      const state = await evaluate('('+paintSnapshot.toString()+')('+JSON.stringify(selector)+','+JSON.stringify(lastPointer)+')');
      if(state) { lastSnapshot=state; readIssue=null; }
      else readIssue='actual Default solid host missing';
      return state;
    } catch(caught) {
      readIssue=String(caught).slice(0,256);
      throw caught;
    }
  };
  const original = [await choose('Type'),await choose('Variant')];
  const marker = '__ariseSolidButtonInkFocus';
  await evaluate(`(() => {
    if(Object.hasOwn(window,${JSON.stringify(marker)})) throw Error('Duplicate Default solid witness');
    window[${JSON.stringify(marker)}] = {focus:document.activeElement,x:scrollX,y:scrollY};
  })()`);
  const move = async(point) => {
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,...point});
    lastPointer={x:point.x,y:point.y};
  };
  const release = (point) => send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,...point});
  const away = () => move({x:0,y:0});
  const observed = async(variant,phase) => {
    const [hover,active] = phases[phase];
    // The real selector state and settled animations define readiness.
    // Paint is a separate assertion, never a predicate that can mask missing
    // hover styling as an unexplained timeout.
    return poll('Default solid '+variant+' '+phase,async() => {
      const s = await read();
      return s?.variant===variant && s.hover===hover && s.active===active && s.transitioning===false ? s : null;
    });
  };
  const ratios = [];
  let held, error;
  try {
    await choose('Type','solid');
    await away();
    // These are known opaque options in the actual showcase. Soft
    // translucent variants require a separate backdrop-dependent witness.
    for(const variant of ['default','primary','warning','destructive']) {
      await choose('Variant',variant);
      await poll('mounted Default solid '+variant,async() => (await read())?.variant===variant);
      await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
      await settle();
      const rest = await observed(variant,'rest');
      const pair = state => [state.ink,state.fill,state.inkToken,state.fillToken];
      ratios.push(assertSolidButtonPaint(rest,variant,'rest'));
      const point=await evaluate(`(() => {
        const button=document.querySelector(${JSON.stringify(selector)}), r=button.getBoundingClientRect();
        const x=r.left+r.width/2,y=r.top+r.height/2;
        return {x,y,hit:button.contains(document.elementFromPoint(x,y))};
      })()`);
      assert.equal(point.hit,true,'Default solid '+variant+': pointer target obscured');
      const {x,y}=point;
      await move({x,y});
      const hover = await observed(variant,'hover');
      ratios.push(assertSolidButtonPaint(hover,variant,'hover'));
      assert.deepEqual(pair(hover),pair(rest),'Default solid '+variant+': hover changed the paint pair');
      held={x,y};
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...held});
      const pressed = await observed(variant,'pressed');
      ratios.push(assertSolidButtonPaint(pressed,variant,'pressed'));
      assert.deepEqual(pair(pressed),pair(rest),'Default solid '+variant+': press changed the paint pair');
      await release(held);
      held=undefined;
      await away();
    }
  } catch(caught) {
    const detail = solidButtonFailureSnapshot(media,lastSnapshot,readIssue);
    error=new Error(String(caught instanceof Error ? caught.message : caught) +
      '; last Default solid snapshot: ' + JSON.stringify(detail), {cause:caught});
    throw error;
  } finally {
    try {
      if(held) await release(held);
      await away();
      try {
        await choose('Variant',original[1]);
        await choose('Type',original[0]);
        await poll('restore Button showcase controls and Default host',async() =>
          (await choose('Type'))===original[0] && (await choose('Variant'))===original[1] &&
          await evaluate(`(() => {
            const button=document.querySelector('[data-showcase-family="default"] button');
            return button?.dataset.type===${JSON.stringify(original[0])} && button?.dataset.variant===${JSON.stringify(original[1])};
          })()`));
      } finally {
        await evaluate(`(() => {
          const prior=window[${JSON.stringify(marker)}];
          try {
            if(prior.focus===document.body) document.activeElement?.blur();
            else if(prior.focus?.isConnected) prior.focus.focus({preventScroll:true});
            if(document.activeElement!==prior.focus) throw Error('Default solid witness lost original focus');
            window.scrollTo({left:prior.x,top:prior.y,behavior:'instant'});
          } finally { delete window[${JSON.stringify(marker)}]; }
        })()`);
      }
    } catch(cleanup) {
      if(error) throw new AggregateError([error,cleanup],'Default solid witness and cleanup failed');
      throw cleanup;
    }
  }
  assert.equal(ratios.length,12,'Default solid missing state samples');
  return Math.min(...ratios);
}
