import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/index.ts';
const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const block = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end));

test('Select public compound handler passes children once to the family-owned primitives', () => {
  const s = read('handlers/select.tsx');
  for (const [start, end, handler] of [['const SelectTrigger =','SelectTrigger.displayName','SelectTriggerHandler'],['const SelectContent =','SelectContent.displayName','SelectContentHandler'],['const SelectItem =','SelectItem.displayName','SelectItemHandler']]) {
    const b = block(s,start,end);
    assert.match(b,new RegExp(`<${handler}\\b[\\s\\S]*?>\\s*\\{children\\}\\s*</${handler}>`));
    assert.doesNotMatch(b,/<SelectPrimitive\.(?:Icon|Portal|Viewport|ItemText|ItemIndicator)\b|<SelectScroll(?:Up|Down)Button\b/);
  }
});
test('Dialog public content forwards caller children once and lets family own its portal/overlay/close', () => {
  const b = block(read('handlers/dialog.tsx'),'const DialogContent =','DialogContent.displayName');
  assert.match(b,/<DialogContentHandler\b[\s\S]*?>\s*\{children\}\s*<\/DialogContentHandler>/);
  assert.doesNotMatch(b,/<DialogPortal\b|<DialogOverlay\b|<DialogPrimitive\.Close\b/);
});
test('all canonical Select families provide real option text rather than dropping children', () => {
  for (const version of VERSIONS) {
    const s = read(`components/${version}/select.tsx`);
    const b = block(s,'const SelectItem =','SelectItem.displayName');
    assert.match(b,/<(?:SelectPrimitive\.ItemText|SelectItemTextBase)\b[^>]*>\s*\{children\}\s*<\/(?:SelectPrimitive\.ItemText|SelectItemTextBase)>/,version);
  }
});

test('Angular overlay hosts use the shared perimeter and Pill keeps its native curves', () => {
  const profiles = {
    'alert-dialog': [1, 'rounded-2xl'], dialog: [1, 'rounded-2xl'], drawer: [1, 'rounded-t-3xl'],
    popover: [1, 'rounded-xl'], tooltip: [1, 'rounded-full'], 'hover-card': [1, 'rounded-xl'],
    toast: [1, 'rounded-2xl'], 'dropdown-menu': [2, 'rounded-xl'], 'context-menu': [2, 'rounded-xl'],
    select: [2, 'rounded-full'], command: [1, 'rounded-xl'],
  };
  for (const [part, [count, radius]] of Object.entries(profiles)) {
    const angular = read('components/angular-corner/' + part + '.tsx');
    const pill = read('components/pill/' + part + '.tsx');
    assert.equal((angular.match(/\bangularFrame\(/g) ?? []).length, count, part);
    assert.doesNotMatch(angular, /clipPath:/, part);
    assert.doesNotMatch(pill, /clipPath:|\[clip-path:|cyber-shape-frame/, part);
    assert.ok(pill.includes(radius), part);
  }
  for (const [side, corners] of [['top','b'], ['bottom','t'], ['left','r'], ['right','l']]) {
    assert.match(read('components/pill/sheet.tsx'), new RegExp(side + ":\\s*'[^'\\n]+rounded-" + corners + "-2xl"), side);
  }
});
test('Angular and Pill choices retain mixed states, directional motion, and distinguish soft selected fill', () => {
  for (const family of ['angular-corner', 'pill']) {
    const checkbox = read('components/' + family + '/checkbox.tsx');
    const radio = read('components/' + family + '/radio-group.tsx');
    const sw = read('components/' + family + '/switch.tsx');
    const state = '[&:is([data-state=checked],[data-state=indeterminate])]:';
    assert.equal(checkbox.split(state + 'bg-[var(--ac-accent)]/20').length - 1, 2);
    assert.match(checkbox, /group-data-\[state=indeterminate\]\/choice-indicator:block/);
    assert.match(sw, /rtl:data-\[state=checked\]/);
    assert.match(sw, /motion-reduce:transition-none/);
    for (const code of [checkbox, radio, sw]) {
      if (family === 'angular-corner') assert.match(code, /angularFocus/);
      else {
        assert.match(code, /focus-visible:outline-offset-2/);
        assert.doesNotMatch(code, /clipPath:|\[clip-path:/);
      }
    }
  }
  assert.doesNotMatch(read('components/angular-corner/checkbox.tsx'), /\[--cyber-focus-color:[^\n]*?\]\/20/);
  assert.match(read('components/angular-corner/checkbox.tsx'), /props\.disabled \? 'disabled'/);
  assert.match(read('components/pill/sonner.tsx'), /'--border-radius': '1rem', \.\.\.style/);
});

test('each family owns the backdrop, while the outer portal still gates lazy modal content', () => {
  for (const [file, part] of [['alert-dialog', 'AlertDialog'], ['drawer', 'Drawer'], ['sheet', 'Sheet']]) {
    for (const version of VERSIONS) {
      const code = read('components/' + version + '/' + file + '.tsx');
      const portals = code.match(new RegExp('<' + part + 'Portal(?:Base)?[^>]*>[\\s\\S]*?<\\/' + part + 'Portal(?:Base)?>', 'g')) ?? [];
      assert.equal(portals.length, 1, version + '/' + file + ' portal');
      const overlays = portals[0].match(new RegExp('<' + part + 'Overlay(?:Base)?(?=\\s|[>/])','g')) ?? [];
      assert.equal(overlays.length, 1, version + '/' + file + ' overlay');
    }
    const b = block(read('handlers/' + file + '.tsx'), file === 'sheet' ? 'const Sheet = ' : 'const ' + part + 'Content =', file === 'sheet' ? 'Sheet.displayName' : part + 'Content.displayName');
    assert.equal((b.match(new RegExp('<' + part + 'ContentHandler\\b', 'g')) ?? []).length, 1, file);
    assert.doesNotMatch(b, new RegExp('<' + part + 'Overlay(?:Handler)?\\b'), file);
    if (file !== 'sheet') assert.match(b, new RegExp('<' + part + 'Portal>\\s*<' + part + 'ContentHandler'));
    if (file === 'drawer') assert.doesNotMatch(b, /w-\[100px\]/);
  }
});
test('overlay gallery gives selected theme to each compound root', () => {
  const gallery = name => readFileSync(new URL('../../../../src/pages/showcases/overlays/' + name + 'Showcase.tsx', import.meta.url), 'utf8');
  for (const name of ['AlertDialog','ContextMenu','Dialog','Drawer','DropdownMenu','HoverCard','Popover','Tooltip']) {
    const code = gallery(name);
    assert.ok(code.includes('<' + name + " version={version} variant={variant} effects={effects ?? 'off'}"), name);
    assert.doesNotMatch(code, new RegExp('<' + name + 'Content version='));
  }
  const sheet = gallery('Sheet');
  assert.match(sheet, /<SheetBase>\s*<SheetTrigger asChild>/);
  assert.equal((sheet.match(/<SheetContent\b/g) ?? []).length, 1);
  for (const part of ['Content','Header','Title','Description']) {
    assert.match(sheet, new RegExp('<Sheet' + part + ' version=\\{version\\} variant=\\{variant\\}'));
  }
});

test('Angular overlay fallback preserves caller-native and borderless Slot paint', async () => {
  const { angularFrame, angularFocus } = await import('../../components/_shared/angular-frame.ts');
  for (const [props, cls, width, tone, expected, native] of [
    [{}, '', 2, 'neutral', 2, false],
    [{}, 'p-0 border-none bg-transparent', 1, 'neutral', 0, false],
    [{style:{clipPath:'none'}},'border-0',1,'neutral',0,true],
    [{style:{border:'2px solid red'}},'',2,'accent',2,true],
    [{asChild:true},'',1,'destructive',1,true],
    [{style:{color:'red'}},'',1,'neutral',1,false],
  ]) {
    const classes=angularFrame(props,cls,width,tone);
    assert.equal(classes.includes('cyber-shape-frame'),!native,classes);
    assert.equal((classes.match(/\[--cyber-border-width:/g)??[]).length,1);
    assert.ok(classes.includes('[--cyber-border-width:'+expected+'px]'));
    assert.equal((classes.match(/\[--cyber-border-color:/g)??[]).length,1);
  }
  assert.match(angularFrame({}),/--ac-text/);
  assert.match(angularFocus({style:{clipPath:'none'}}),/forced-colors:focus-visible:\[outline-color:Highlight\]/);
});
test('overlay keyboard selection draws actual forced-color stroke and slots receive one child', () => {
  for (const family of ['angular-corner','pill']) {
    for(const part of ['dialog','sheet','drawer','select']) assert.match(read('components/'+family+'/'+part+'.tsx'),/props\.asChild \? children : <>/, family+'/'+part);
    for(const part of ['checkbox','radio-group','switch']) assert.match(read('components/'+family+'/'+part+'.tsx'),/props\.asChild \? props\.children : </,family+'/'+part);
    for(const part of ['dropdown-menu','context-menu','select']) assert.match(read('components/'+family+'/'+part+'.tsx'),/forced-colors:focus:\[outline:2px_solid_Highlight\]/,family+'/'+part);
    assert.match(read('components/'+family+'/command.tsx'),/forced-colors:aria-selected:\[outline:2px_solid_Highlight\]/);
    for(const part of ['dialog','sheet','toast']) assert.match(read('components/'+family+'/'+part+'.tsx'),/forced-colors:focus-visible:\[outline-color:Highlight\]/);
  }
});

test('Folded overlays reserve decoration and paint actual hosts', () => {
  for(const part of ['dialog','sheet']) {
    const s=read('components/quantum-gate/'+part+'.tsx');
    assert.match(s,/cyber-shape-frame-after/);assert.match(s,/before:absolute before:inset-0/);assert.doesNotMatch(s,/relative before:absolute|clipPath:|\[clip-path:/);
  }
  for(const [part,count] of [['popover',1],['tooltip',1],['dropdown-menu',2],['select',2]]) {
    const s=read('components/quantum-gate/'+part+'.tsx');assert.equal((s.match(/cyber-shape-frame\b/g)??[]).length,count);assert.doesNotMatch(s,/clipPath:|\[clip-path:/);
  }
  for(const family of ['compact','data-panel','energy-shield','holo-frame','quantum-gate']) {
    const s=read('components/'+family+'/switch.tsx');assert.match(s,/overlayFrame\(/);assert.match(s,/--cyber-focus-color/);assert.match(s,/rtl:data-\[state=checked\]/);assert.doesNotMatch(s,/TRACK_CLIP|clipPath:/);
  }
});
test('Honeycomb shells retain menu accent cuts, hex choices and Sonner-owned native paint', () => {
  const h=part=>read('components/honey-comb/'+part+'.tsx');
  for(const [part,n] of [['dialog',1],['popover',1],['tooltip',1],['hover-card',1],['toast',1],['select',2],['command',1],['dropdown-menu',2],['context-menu',2]]) {
    const s=h(part);assert.equal((s.match(/cyber-shape-frame\b/g)??[]).length,n,part);assert.doesNotMatch(s,/clipPath:|polygon\(3%_0%,97%_0%/);if(part.endsWith('menu'))assert.match(s,/polygon\(2%_0,100%_0,100%_100%,0_100%,0_20%\)/);
  }
  for(const part of ['checkbox','radio-group','switch'])assert.match(h(part),/cyber-shape-frame cyber-shape-hex-flat/);
  assert.match(h('switch'),/--cyber-hex-flat-shoulder:0\.1/);assert.match(h('switch'),/rtl:data-\[state=checked\]:-translate-x-\[22px\]/);
  assert.doesNotMatch(h('sonner'),/clip-path|cyber-shape-frame/);assert.match(h('sonner'),/'--normal-border': 'var\(--hc-border,/);
});
test('residual overlay frame honors native style, Slot, and border-none', async()=>{
  const {overlayFrame,overlayFocus}=await import('../../components/_shared/overlay-frame.ts');const edge='[--cyber-border-color:var(--hc-border)]';
  for(const [props,cls,native,width] of [[{},'border-none',false,0],[{style:{clipPath:'none'}},'border-0',true,0],[{asChild:true},'',true,2],[{style:{borderWidth:'3px'}},'',true,2],[{},'',false,2]]) {
    const result=overlayFrame(props,cls,edge,2,'cyber-shape-frame cyber-shape-hex-flat');assert.equal(result.includes('cyber-shape-frame'),!native);assert.equal((result.match(/\[--cyber-border-width:/g)??[]).length,1);assert.ok(result.includes('[--cyber-border-width:'+width+'px]'));
  }
  assert.match(overlayFocus({asChild:true},''),/forced-colors:focus-visible:\[outline-color:Highlight\]/);
});

test('concave Honey drawer maintains a continuous recessed contour with an inert paint layer', () => {
  const s=read('components/honey-comb/drawer.tsx');
  const css=read('components/honey-comb/drawer-frame.css');
  assert.match(s,/overlayFrame\(props, className/);
  assert.match(s,/shouldUseShapeFrame\(props.style, props.asChild\) && <span aria-hidden="true"/);
  assert.match(s,/props\.asChild \? children : <>/);
  assert.match(css,/clip-path: polygon\(evenodd/);
  assert.match(css,/container-type: size/);
  assert.match(css,/pointer-events: none/);
  assert.match(css,/tan\(calc\(atan2\(3cqh, 2cqw\) \/ 2\)\)/);
  assert.match(css,/CanvasText/);
  assert.doesNotMatch(s,/import ['"]\.\/drawer-frame\.css['"]/);
  const index=readFileSync(new URL('../../../../src/index.css',import.meta.url),'utf8');
  assert.equal(index.split('@import "./ui/components/honey-comb/drawer-frame.css";').length,2);
  for(const [W,H] of [[1,1],[320,40],[360,600],[1536,180],[1920,1000],[256,4096]]) for(const requested of [0,1,2,12]) {
    const s=Math.min(requested,W*.01,H*.2),run=.02*W,rise=.03*H,shift=s*Math.tan(Math.atan2(rise,run)/2);
    const xA=.03*W-shift,xB=.05*W-shift;
    assert.ok(s<xA&&xA<xB&&xB<W/2);
    assert.ok(rise+s<H-s);
    const normal=(x,y)=>(-rise*(x-.03*W)+run*y)/Math.hypot(run,rise);
    assert.ok(Math.abs(normal(xA,s)-s)<1e-10);
    assert.ok(Math.abs(normal(xB,rise+s)-s)<1e-10);
  }
});

test('all octagonal switch sizes declare local corners and preserve focus clearance',()=>{
  const expected={compact:[3,4,6],'data-panel':[3,5,7],'energy-shield':[5,7,9],'holo-frame':[4,6,8],'quantum-gate':[4,6,8],'angular-corner':[4,6,8]};
  for(const [family,cuts] of Object.entries(expected)){
    const s=read('components/'+family+'/switch.tsx'); const b=s.slice(s.indexOf('const getSizeStyles'),s.indexOf('const getThumbSizeStyles'));
    assert.deepEqual([...b.matchAll(/--corner:(\d+)px/g)].map(x=>+x[1]),[...cuts,cuts[1]],family);
    assert.match(s,/h-2\.5 w-2\.5 translate-x-\[5px\] data-\[state=checked\]:translate-x-\[17px\] rtl:-translate-x-\[5px\] rtl:data-\[state=checked\]:-translate-x-\[17px\]/,family);
    for(const [i,[W,H,D,x]] of [[32,16,10,5],[44,24,16,6],[56,32,24,6]].entries()){
      const focus=3,y=(H-D)/2,cut=cuts[i];assert.ok(y>=focus&&x>=focus,family);assert.ok(x+.3*D+y-cut>=focus*Math.SQRT2,family);assert.ok(W-D-x>x);
    }
  }
  assert.match(read('components/honey-comb/switch.tsx'),/h-4 w-4 ring-0 transition-transform motion-reduce:transition-none translate-x-\[6px\] data-\[state=checked\]:translate-x-\[22px\] rtl:-translate-x-\[6px\] rtl:data-\[state=checked\]:-translate-x-\[22px\]/);
});
test('focus guards let framed focus grow and retain native clipped-host outline',async()=>{
  const {overlayFocus}=await import('../../components/_shared/overlay-frame.ts'); const {angularFocus}=await import('../../components/_shared/angular-frame.ts');
  for(const fn of [p=>overlayFocus(p,'[--cyber-focus-color:white]'),angularFocus]){
    assert.doesNotMatch(fn({}),/--cyber-focus-width/);
    for(const props of [{style:{clipPath:'inset(1px)'}},{style:{border:0}},{asChild:true}]) { const cls=fn(props);assert.match(cls,/focus-visible:outline-offset-\[-2px\]/);assert.doesNotMatch(cls,/focus-visible:outline-none/);assert.match(cls,/forced-colors:focus-visible:\[outline-color:Highlight\]/); }
  }
  const qg=read('components/quantum-gate/select.tsx').split('const SelectScrollUpButton')[0];assert.equal((qg.match(/overlayFocus\(/g)??[]).length,1);assert.doesNotMatch(qg,/focus-visible:outline-none|--cyber-focus-width/);
  assert.match(read('components/quantum-gate/switch.tsx'),/data-\[state=checked\]:\[--cyber-focus-color:var\(--qg-fold-light,/);
});

test('checked Angular and Pill switch thumbs use selected provider ink',()=>{
  for(const family of ['angular-corner','pill']){
    const s=read('components/'+family+'/switch.tsx');
    assert.match(s,/data-\[state=checked\]:bg-\[var\(--df-accent-foreground,var\(--color-accent-foreground\)\)\]/);
  }
  assert.match(read('components/pill/switch.tsx'),/forced-colors:focus-visible:\[outline-color:Highlight\]/);
});

test('direct combobox delegates its painted perimeter to the inner Command, not a clipped rectangle',()=>{
  for(const family of ['angular-corner','pill']){
    const s=read('components/'+family+'/combobox.tsx');
    assert.match(s,/<PopoverContent style=\{\{ clipPath: 'none', border: 0, padding: 0, width: 200, background: 'transparent', boxShadow: 'none' \}\}>/);
    assert.match(s,/<Command aria-label=\{placeholder\}>/);
    assert.doesNotMatch(s,/AC_CLIP_PATH|<Command className="border-none">/);
    if(family==='pill')assert.equal((s.match(/rounded-full border/g)??[]).length,2);
  }
});

test('Angular Menubar owns three real frame shells and Pill retains distinct curves',()=>{
 const a=read('components/angular-corner/menubar.tsx'),p=read('components/pill/menubar.tsx');
 assert.equal((a.match(/angularFrame\(props, className\)/g)??[]).length,3);assert.equal((a.match(/shouldUseShapeFrame\(props.style, props.asChild\) && rowContour/g)??[]).length,5);assert.doesNotMatch(a,/border border-\[var\(--ac-border\)\]|clipPath:/);assert.doesNotMatch(p,/clipPath:|clip-path:|--corner:/);
 assert.equal((p.match(/rounded-full/g)??[]).length,3);assert.equal((p.match(/rounded-xl/g)??[]).length,2);assert.equal((p.match(/rounded-lg/g)??[]).length,3);
});
test('Menubar retains keyboard focus, mixed indicators, single Slot child and reduced motion',()=>{
 for(const family of ['angular-corner','pill']){const s=read('components/'+family+'/menubar.tsx');assert.equal((s.match(/forced-colors:focus:\[outline:2px_solid_Highlight\]/g)??[]).length,5);assert.equal((s.match(/props.asChild \? children : <>/g)??[]).length,3);assert.match(s,/group-data-\[state=indeterminate\]\/choice-indicator:block/);assert.equal((s.match(/motion-reduce:animate-none/g)??[]).length,2);assert.doesNotMatch(s,/focus:text-\[var\(--ac-bg\)\]/);}
});

test('filled and selected angular and pill overlays retain contrast against actual accent fills',()=>{
  const selected='var(--df-accent-foreground,var(--color-accent-foreground))';
  for(const family of ['angular-corner','pill']) {
    for(const part of ['dropdown-menu','context-menu','select','command','toast','sonner','sheet']){
      const code=read('components/'+family+'/'+part+'.tsx');
      assert.doesNotMatch(code,/text-\[var\(--ac-bg\)\]/);
      assert.ok(code.includes(selected),family+'/'+part);
      if(['dropdown-menu','context-menu','select'].includes(part))assert.match(code,/focus:outline-offset-\[-2px\]/);
      if(part==='command')assert.match(code,/aria-selected:outline-offset-\[-2px\]/);
    }
  }
});
test('all Arise AlertDialog families use a single isolated real Dialog facade',()=>{
 const facade=read('components/_base/alert-dialog-primitives.tsx');
 assert.match(read('components/_base/alert-dialog.tsx'),/import \* as AlertDialogPrimitive from '\.\/alert-dialog-primitives'/);
 assert.match(read('components/_base/radix-bridge.ts'),/export \* as AlertDialogPrimitive from '\.\/alert-dialog-primitives'/);
 assert.match(read('handlers/alert-dialog.tsx'),/import \* as AlertDialogPrimitive from "\.\.\/components\/_base\/alert-dialog-primitives"/);
 for(const family of VERSIONS) {const s=read('components/'+family+'/alert-dialog.tsx');assert.match(s,/from ['"](?:\.\.\/|@\/ui\/components\/)_base\/alert-dialog['"]/,family);assert.doesNotMatch(s,/from ['"]@radix-ui\/react-alert-dialog['"]/,family);}
 assert.equal((facade.match(/DialogPrimitive\.createDialogScope\(\)/g)??[]).length,1);assert.equal((facade.match(/const scope = useAlertDialogScope\(undefined\)/g)??[]).length,9);
 assert.match(facade,/<DialogPrimitive.Root \{\.\.\.scope\} \{\.\.\.props\} modal=\{true\} \/>/);assert.match(facade,/<DialogPrimitive.Portal \{\.\.\.scope\} \{\.\.\.props\} \/>/);
 assert.match(facade,/<DialogPrimitive.WarningProvider contentName="AlertDialogContent" titleName="AlertDialogTitle" docsSlug="alert-dialog">/);
 assert.match(facade,/<DialogPrimitive.Content\s+role="alertdialog"\s+\{\.\.\.scope\}\s+\{\.\.\.props\}[\s\S]*?>\s*\{children\}\s*<\/DialogPrimitive.Content>/);
 assert.match(facade,/onOpenAutoFocus=\{event => \{\s*onOpenAutoFocus\?\.\(event\);\s*if \(!event.defaultPrevented\) \{\s*event.preventDefault\(\);\s*cancelRef.current\?\.focus\(\{ preventScroll: true \}\)/);
 assert.match(facade,/import \{ preventAlertOutsidePointer \} from '\.\/alert-outside-pointer'/);
 assert.match(facade,/onPointerDownOutside=\{preventAlertOutsidePointer\}/);
 assert.match(facade,/onInteractOutside=\{event => event.preventDefault\(\)\}/);assert.doesNotMatch(facade,/onEscapeKeyDown=|onCloseAutoFocus=|<Slottable\b/);
 assert.match(facade,/<DialogPrimitive.Close \{\.\.\.scope\} \{\.\.\.props\} ref=\{ref\} \/>/);assert.match(facade,/<DialogPrimitive.Close \{\.\.\.scope\} \{\.\.\.props\} ref=\{composedRef\} \/>/);
});
test('Alert outside pointer always prevents dismissal and only cancels native primary mouse or pen down',async()=>{
 const {preventAlertOutsidePointer}=await import('../../components/_base/alert-outside-pointer.ts');
 const primary={pointerType:'mouse',isPrimary:true,button:0,ctrlKey:false,cancelable:true};
 const cases=[
  ['primary mouse',{},true],
  ['primary pen',{pointerType:'pen'},true],
  ['touch',{pointerType:'touch'},false],
  ['unknown pointer',{pointerType:''},false],
  ['nonprimary mouse',{isPrimary:false},false],
  ['nonprimary pen',{pointerType:'pen',isPrimary:false},false],
  ['right button',{button:2},false],
  ['middle button',{button:1},false],
  ['Control-left',{ctrlKey:true},false],
  ['not cancelable',{cancelable:false},false],
 ];
 for(const [label,changes,native] of cases){
  const calls=[];
  const originalEvent={...primary,...changes,preventDefault(){calls.push('native');}};
  const event={detail:{originalEvent},preventDefault(){calls.push('custom');}};
  preventAlertOutsidePointer(event);
  assert.deepEqual(calls,native?['custom','native']:['custom'],label);
 }
});
