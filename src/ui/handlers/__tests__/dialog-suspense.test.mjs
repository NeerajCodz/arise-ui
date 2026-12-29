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
