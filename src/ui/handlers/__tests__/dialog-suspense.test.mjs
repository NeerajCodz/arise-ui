import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = p => readFileSync(new URL(p, import.meta.url),'utf8');
test('handler maintains local Suspense by default and coordinates only opted-in descendants', () => {
  const source=read('../../core/create-handler.tsx');
  assert.match(source,/parentSuspenseContext\?: React.Context<boolean>/);
  assert.match(source,/parentSuspenseContext = UncoordinatedSuspense/);
  assert.match(source,/const coordinated = React.useContext\(parentSuspenseContext\)/);
  assert.match(source,/return coordinated \? component : <Suspense fallback=\{<LoadingComponent \/>\}>\{component\}<\/Suspense>/);
});
test('Dialog family content remains a boundary while all lazy structural child handlers participate', () => {
  const source=read('../dialog.tsx');
  assert.match(source,/const DialogContentBoundaryContext = React.createContext\(false\)/);
  for (const part of ['Content','Header','Footer','Title','Description']) {
    const b=source.slice(source.indexOf(`const Dialog${part}Handler =`));
    assert.match(b.split('});',1)[0],/parentSuspenseContext:\s*DialogContentBoundaryContext/);
  }
  const contentWrapper=source.slice(source.indexOf('const DialogContent ='),source.indexOf('DialogContent.displayName'));
  assert.match(contentWrapper, /<React.Suspense fallback=\{null\}>\s*<DialogContentBoundaryContext.Provider value=\{true\}>\s*<DialogContentHandler\b[\s\S]*?>\s*\{children\}\s*<\/DialogContentHandler>\s*<\/DialogContentBoundaryContext.Provider>\s*<\/React.Suspense>/);
  assert.doesNotMatch(source,/console\.error\s*=|VisuallyHidden|aria-hidden="true"/);
});

test('alert, drawer and both Sheet public Content paths coordinate lazy modal descendants',()=>{
 for(const [file,fam,parts] of [['alert-dialog','AlertDialog',['Content','Action','Cancel','Title','Description','Header','Footer','Overlay']],['drawer','Drawer',['Content','Overlay','Title','Description','Header','Footer']],['sheet','Sheet',['Content','Overlay','Title','Description','Header','Footer']]]){
   const s=read('../'+file+'.tsx');assert.match(s,new RegExp('const '+fam+'ContentBoundaryContext = React.createContext\\(false\\)'));
   for(const part of parts){ const name=fam+part+(fam==='Sheet'&&part==='Content'?'Renderer':'Handler');const h=s.slice(s.indexOf('const '+name+' =')).split('});',1)[0];assert.match(h,new RegExp('parentSuspenseContext:\\s*'+fam+'ContentBoundaryContext'),name); }
   if(fam==='Sheet'){assert.match(s,/<React.Suspense fallback=\{null\}>\s*<SheetContentBoundaryContext.Provider value=\{true\}>\s*<SheetContentRenderer ref=\{ref\} \{\.\.\.props\} \/>/);assert.match(s,/Content: SheetContentHandler,/);assert.match(s,/SheetContentHandler as SheetContent,/);}
   else {const b=s.slice(s.indexOf('const '+fam+'Content ='),s.indexOf(fam+'Content.displayName'));assert.match(b,new RegExp('<React.Suspense fallback=\\{null\\}>\\s*<'+fam+'ContentBoundaryContext.Provider value=\\{true\\}>\\s*<'+fam+'Portal>\\s*<'+fam+'ContentHandler\\b'));}
 }
});
test('AlertDialog asChild retains one caller host and fallback labels use Radix ids',()=>{
 const s=read('../alert-dialog.tsx'),b=s.slice(s.indexOf('const AlertDialogContent ='),s.indexOf('AlertDialogContent.displayName'));
 assert.match(b,/let content = children/);assert.match(b,/if \(props.asChild\)/);assert.match(b,/React.cloneElement\(children, undefined, <>\{children.props.children\}\{fallback\}<\/>\)/);
 assert.match(b,/<AlertDialogPrimitive.Title className="sr-only">\{ariaLabel\?\.trim\(\) \|\| "Confirmation"\}<\/AlertDialogPrimitive.Title>/); assert.match(b,/slotProps\?\.\["aria-label"\] \?\? props\["aria-label"\]/);assert.match(b,/<AlertDialogPrimitive.Description className="sr-only">Confirm or cancel this action.<\/AlertDialogPrimitive.Description>/);
 assert.match(b,/<AlertDialogContentHandler[\s\S]*?\{\.\.\.props\}\s*>\s*\{content\}\s*<\/AlertDialogContentHandler>/);assert.doesNotMatch(b,/aria-labelledby=\{|aria-describedby=\{|React.useId\(|fallbackTitleId|fallbackDescriptionId/);
});
test('Alert Cancel registration isolates owner detach and preserves callback cleanup', async()=>{
  const {registerAlertCancelRef}=await import('../../components/_base/alert-cancel-ref.ts');
  const registration={current:null}, first={current:null}, second={current:null};
  const firstNode={}, secondNode={}, events=[], objectRef={current:null};
  const caller=node=>{events.push(['attach',node]);return ()=>events.push(['cleanup',node]);};
  const cleanup=registerAlertCancelRef(registration,first,caller,firstNode);
  assert.equal(registration.current,firstNode);assert.equal(first.current,firstNode);assert.equal(typeof cleanup,'function');
  registerAlertCancelRef(registration,second,objectRef,secondNode);assert.equal(registration.current,secondNode);assert.equal(objectRef.current,secondNode);
  cleanup();assert.equal(first.current,null);assert.equal(registration.current,secondNode);assert.deepEqual(events,[['attach',firstNode],['cleanup',firstNode]]);
  registerAlertCancelRef(registration,second,objectRef,null);assert.equal(second.current,null);assert.equal(objectRef.current,null);assert.equal(registration.current,null);
});
test('Alert Cancel legacy callback gets null without clearing another mounted Cancel',async()=>{
  const {registerAlertCancelRef}=await import('../../components/_base/alert-cancel-ref.ts');
  const registration={current:null}, first={current:null}, second={current:null};
  const firstNode={}, secondNode={}, events=[], objectRef={current:null}; const legacy=node=>{events.push(node);};
  assert.equal(registerAlertCancelRef(registration,first,legacy,firstNode),undefined);registerAlertCancelRef(registration,second,objectRef,secondNode);
  assert.equal(registerAlertCancelRef(registration,first,legacy,null),undefined);assert.deepEqual(events,[firstNode,null]);assert.equal(first.current,null);assert.equal(registration.current,secondNode);
  registerAlertCancelRef(registration,second,objectRef,null);assert.equal(registration.current,null);
});
