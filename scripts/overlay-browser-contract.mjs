import assert from 'node:assert/strict';
import { opaqueColor } from './sdk-consumer-browser-contract.mjs';

// Serialize this self-contained function into the actual Chromium page.
// Count portal backdrops by observed layout/state, never by a family CSS alias.
export function overlaySnapshot(triggerSelector) {
  const roles=[...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
  const open=roles.filter(el=>el.getAttribute('data-state')==='open');
  const modal=open[0];
  const trigger=document.querySelector(triggerSelector);
  const viewport=[innerWidth,innerHeight];
  const bounds=el=>{
    const {left,top,right,bottom,width,height}=el.getBoundingClientRect();
    return {left,top,right,bottom,width,height};
  };
  const allBackdrops=[...document.querySelectorAll('[data-state]')].filter(el=>{
    if(roles.some(role=>role===el||role.contains(el)))return false;
    const s=getComputedStyle(el),r=bounds(el);
    return s.position==='fixed'&&r.left<=1&&r.top<=1&&r.right>=innerWidth-1&&r.bottom>=innerHeight-1;
  });
  const backdrops=allBackdrops.map(el=>{
    const s=getComputedStyle(el);
    return {state:el.getAttribute('data-state'),display:s.display,visibility:s.visibility,
      opacity:Number(s.opacity),background:s.backgroundColor,filter:s.backdropFilter,
      pointer:s.pointerEvents,portal:!document.querySelector('main')?.contains(el)};
  });
  const result={viewport,roles:roles.length,open:open.length,backdrops,triggerFocused:trigger===document.activeElement};
  if(!modal)return result;
  const title=document.getElementById(modal.getAttribute('aria-labelledby')||'');
  const desc=document.getElementById(modal.getAttribute('aria-describedby')||'');
  const box=bounds(modal),style=getComputedStyle(modal);
  const candidates=[[2,2],[innerWidth-3,2],[2,innerHeight-3],[innerWidth-3,innerHeight-3]];
  const outside=candidates.find(([x,y])=>x<box.left||x>box.right||y<box.top||y>box.bottom);
  const hit=outside&&document.elementFromPoint(...outside);
  return {...result,modal:{role:modal.getAttribute('role'),box,title:title?.textContent?.trim(),description:desc?.textContent?.trim(),
    contained:!!(title&&desc&&modal.contains(title)&&modal.contains(desc)),
    portal:document.body.contains(modal)&&!document.querySelector('main')?.contains(modal),
    focused:modal.contains(document.activeElement),display:style.display,visibility:style.visibility,opacity:Number(style.opacity),
    clipPath:style.clipPath,radius:parseFloat(style.borderTopLeftRadius),border:parseFloat(style.borderTopWidth),
    borderStyle:style.borderTopStyle,borderColor:style.borderTopColor,
    backdropHit:!!(hit&&allBackdrops.some(el=>el===hit||el.contains(hit))),
    handles:[...modal.querySelectorAll('div')].filter(el=>{
      const s=getComputedStyle(el),r=bounds(el);
      return s.display!=='none'&&s.visibility!=='hidden'&&r.width>=90&&r.width<=110&&r.height>=6&&r.height<=10&&parseFloat(s.borderTopLeftRadius)>0;
    }).length,
  }};
}

// First committed accessibility snapshot never waits away a missing label.
// A second settled snapshot independently validates actual portal paint/hit.
export function assertOverlaySnapshot(state,{role='dialog',title,description,paint=false,shape,handles,expectFocus=true}) {
  assert.equal(state.open,1,'expected exactly one open modal');
  assert.equal(state.roles,1,'unexpected additional modal DOM');
  const modal=state.modal;
  assert.ok(modal, 'missing modal');
  assert.equal(modal.role,role);
  assert.equal(modal.title,title,'modal accessible title must commit with content');
  assert.equal(modal.description,description,'modal accessible description must commit with content');
  assert.equal(modal.contained,true,'modal references must point inside actual portal');
  assert.equal(modal.portal,true,'modal must be outside the gallery or consumer main root');
  if(!paint)return;
  const b=modal.box;
  assert.ok(b&&[b.left,b.top,b.right,b.bottom,b.width,b.height].every(Number.isFinite)&&
    b.width>0&&b.height>0&&b.left>=-1&&b.top>=-1&&b.right<=state.viewport[0]+1&&b.bottom<=state.viewport[1]+1,'modal is clipped or unlaid');
  assert.ok(modal.display!=='none'&&modal.visibility==='visible'&&modal.opacity>0,'modal paint is hidden');
  if(expectFocus)assert.equal(modal.focused,true,'real modal did not contain focus');
  assert.equal(state.backdrops.length,1,'expected exactly one fullscreen backdrop');
  const backdrop=state.backdrops[0];
  assert.ok(backdrop.state==='open'&&backdrop.display!=='none'&&backdrop.visibility==='visible'&&backdrop.opacity>0&&
    (opaqueColor(backdrop.background)||(typeof backdrop.filter==='string'&&backdrop.filter!=='none'&&backdrop.filter!=='')),'backdrop has no visible paint');
  assert.equal(backdrop.portal,true,'backdrop is not in portal');
  assert.notEqual(backdrop.pointer,'none','backdrop cannot intercept underlying input');
  assert.equal(modal.backdropHit,true,'actual outside point does not hit the single backdrop');
  if(shape==='angular') assert.match(modal.clipPath,/^polygon\(/,'expected actual clipped angular modal');
  if(shape==='angular-native') assert.ok(modal.clipPath==='none'&&modal.border>=2&&modal.borderStyle==='solid'&&opaqueColor(modal.borderColor),'expected actual native two-pixel border on caller-owned Angular Slot');
  if(shape==='pill') assert.ok(modal.radius>0&&modal.clipPath==='none'&&modal.border>0,'expected actual rounded Pill modal');
  if(handles!==undefined)assert.equal(modal.handles,handles,'unexpected Drawer handle count');
}

export function assertOverlayClosed(state) {
  assert.equal(state.roles,0,'closed modal is still mounted');
  assert.equal(state.open,0,'modal did not close');
  assert.equal(state.backdrops.length,0,'stale portal backdrop after dismissal');
  assert.equal(state.triggerFocused,true,'focus did not return to original trigger');
}
