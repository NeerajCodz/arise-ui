import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import * as Radix from '@radix-ui/react-dropdown-menu';
import { compile, optimize } from '@tailwindcss/node';
import PublicMenu from '../../../handlers/dropdown-menu';
import { DropdownMenuItem as HoneyItem } from '../../honey-comb/dropdown-menu';

const marker='arise-honey-dropdown-action';
const cssPath=new URL('../../honey-comb/dropdown-item-focus.css',import.meta.url);

function render(children:React.ReactNode, publicMenu:boolean) {
  const Root=publicMenu?PublicMenu:Radix.Root;
  return new Promise<string>((resolve,reject)=>{
    let html='';
    const output=new PassThrough();
    output.on('data',chunk=>{html+=chunk;});
    output.on('end',()=>resolve(html));
    output.on('error',reject);
    const stream=renderToPipeableStream(<Root open modal={false} {...(publicMenu?{version:'honey-comb' as const}:{})}>
      <Radix.Trigger>Open actions</Radix.Trigger>
      <Radix.Content forceMount>{children}</Radix.Content>
    </Root>,{onAllReady(){stream.pipe(output);},onError:reject});
  });
}

function byId(html:string,id:string) {
  const node=html.match(new RegExp('<(?:div|a)\\b[^>]*\\bid="'+id+'"[^>]*>'))?.[0];
  assert.ok(node,id+' must be the real native action row');
  return node;
}

test('ordinary public and direct Honey actions keep their real menuitem host and own the beveled focus paint',async()=>{
  const publicMarkup=await render(<PublicMenu.Item id="pub-row" inset>Open dossier</PublicMenu.Item>,true);
  const directMarkup=await render(<HoneyItem id="direct-row">Open dossier</HoneyItem>,false);
  for(const [html,id] of [[publicMarkup,'pub-row'],[directMarkup,'direct-row']]) {
    const host=byId(html,id);
    assert.match(host,/^<div role="menuitem"/);
    assert.match(host,/data-radix-collection-item/);
    assert.ok(host.includes(marker),'ordinary native action should attach the contour to its own host');
    assert.match(html,new RegExp('id="'+id+'"[^>]*>Open dossier</div>'));
    assert.doesNotMatch(host,/forced-colors:focus:\[outline:2px_solid_Highlight\]/);
  }
  assert.match(byId(publicMarkup,'pub-row'),/pl-8/);
});

test('explicit Slot and raw caller focus/geometry never receive the theme paint pseudo',async()=>{
  const html=await render(<>
    <PublicMenu.Item id="slot" asChild><a href="#owner" style={{clipPath:'none',outline:'3px solid red'}}>Open link</a></PublicMenu.Item>
    <PublicMenu.Item id="inline" style={{clipPath:'none',border:'3px solid red'}}>Owned shape</PublicMenu.Item>
    <PublicMenu.Item id="plain-slot" asChild><a href="#owner">Existing styled Slot</a></PublicMenu.Item>
    <PublicMenu.Item id="native-border" style={{border:'3px solid red'}}>Native border</PublicMenu.Item>
    <PublicMenu.Item id="native-slot" asChild><a href="#owner" style={{border:'3px solid red'}}>Native Slot border</a></PublicMenu.Item>
    <PublicMenu.Item id="focus" style={{outline:'4px solid blue'}}>Owned focus</PublicMenu.Item>
    <PublicMenu.Item id="class" className="clip-path-none focus-visible:ring-4">Class geometry</PublicMenu.Item>
    <PublicMenu.Item id="raw" dangerouslySetInnerHTML={{__html:'<span>raw dossier</span>'}}/>
    <PublicMenu.Item id="unstyled" uiType="unstyled">Plain row</PublicMenu.Item>
    <PublicMenu.Item id="disabled" disabled>Unavailable</PublicMenu.Item>
  </>,true);
  for(const id of ['slot','inline','plain-slot','native-border','native-slot','focus','class','raw','unstyled','disabled']) assert.ok(!byId(html,id).includes(marker),id);
  assert.match(byId(html,'slot'),/^<a href="#owner" style="clip-path:none;outline:3px solid red" role="menuitem"/);
  assert.match(byId(html,'inline'),/style="clip-path:none;border:3px solid red"/);
  assert.match(byId(html,'plain-slot'),/^<a href="#owner" role="menuitem"/);
  assert.ok(byId(html,'plain-slot').includes('[clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]'),
    'normal unowned Slot must retain the existing bevel without adopting the pseudo');
  for(const id of ['native-border','native-slot']) {
    const host=byId(html,id);
    assert.match(host,/style="border:3px solid red"/);
    assert.ok(!host.includes('[clip-path:polygon'),'raw owner border must not remain under the old theme clip');
  }
  assert.match(byId(html,'focus'),/style="outline:4px solid blue"/);
  assert.match(html,/id="raw"[^>]*><span>raw dossier<\/span><\/div>/);
  assert.match(byId(html,'disabled'),/aria-disabled="true" data-disabled=""/);
});


test('caller before utilities keep the old bevel and native focus without borrowing the caller pseudo',async()=>{
  const html=await render(<>
    <PublicMenu.Item id="caller-before" className="before:content-['guest'] before:absolute before:bg-red-500">Caller decoration</PublicMenu.Item>
    <PublicMenu.Item id="nested-before" className="focus:before:bg-red-500">Nested before</PublicMenu.Item>
    <PublicMenu.Item id="explicit-before" className="[&::before]:content-['guest']">Explicit before</PublicMenu.Item>
    <PublicMenu.Item id="independent-after" className="focus:after:bg-red-500">Separate after</PublicMenu.Item>
    <PublicMenu.Item id="still-stock">Stock</PublicMenu.Item>
  </>,true);
  for(const id of ['caller-before','nested-before','explicit-before']) {
    const host=byId(html,id);
    assert.match(host,/^<div role="menuitem"/);
    assert.ok(!host.includes(marker),id+' must not style the caller pseudo');
    assert.ok(host.includes('[clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]'),id+' must retain the native bevel');
    assert.ok(host.includes('forced-colors:focus:[outline:2px_solid_Highlight]'),id+' must retain native forced focus');
  }
  for(const id of ['independent-after','still-stock']) assert.ok(byId(html,id).includes(marker),id+' must keep the owned focus paint');
  const classes=byId(html,'caller-before').match(/class="([^"]+)"/)?.[1].replaceAll('&#x27;',"'").split(/\s+/)??[];
  const compiler=await compile('@import "tailwindcss";\n'+readFileSync(cssPath,'utf8'),{base:process.cwd(),onDependency(){}});
  const css=optimize(compiler.build(classes),{}).code;
  assert.match(css,/--tw-content:\s*"guest"/,'the caller pseudo utility really compiles');
  assert.match(css,/clip-path:\s*polygon\(2%\s+0,/,'the ordinary native bevel remains compiled');
  assert.match(css,/outline:\s*2px solid highlight/i,'the native forced outline remains compiled');
});

test('Honey actions distinguish caller host before from descendant paint and selector text',async()=>{
  const ancestor="[.caller-scope_&:before]:content-['ancestor-ink']";
  const nestedAncestor="[[data-zone]_&::before]:[background-color:red]";
  const subjectAttribute="[&[data-zone]::before]:content-['subject-ink']";
  const filteredSubject="[&:not([data-quiet])::before]:content-['filtered-ink']";
  const escaped=String.raw`[.caller\_scope_&.item\_alpha:before]:content-['escaped-ink']`;
  const child="[&_.child:before]:content-['child-ink']";
  const owned=[
    ancestor,nestedAncestor,subjectAttribute,filteredSubject,escaped,
    "[.caller-scope_&]:before:content-['stacked-ink']",
    "[:where(&)::before]:content-['caller-ink']",
    "[&_.child:before,&:focus:before]:[background-color:red]",
  ];
  const unowned=[
    child,"[&>.child::before]:content-['child-ink']","[&+svg:before]:content-['peer-ink']",
    "[&_span]:before:content-['child-ink']","*:before:content-['child-ink']",
    "[&[title='before:']]:[color:red]",String.raw`[&.x\:before]:[color:red]`,
    "[&:has(.child:before)]:[color:red]","[.caller-scope_&::after]:content-['after-ink']",
  ];
  const classes=[...owned,...unowned];
  const markup=await render(<>{classes.map((className,index)=>
    <PublicMenu.Item key={index} id={'scope-'+index} className={className}>Native action</PublicMenu.Item>)}</>,true);
  for(const [index,className] of classes.entries()){
    const host=byId(markup,'scope-'+index);
    assert.match(host,/^<div role="menuitem"/);
    assert.match(host,/data-radix-collection-item/);
    assert.equal(host.includes(marker),!owned.includes(className),className);
    if(owned.includes(className)){
      assert.ok(host.includes('[clip-path:polygon(2%_0,100%_0,100%_100%,0_100%,0_20%)]'),className);
      assert.ok(host.includes('forced-colors:focus:[outline:2px_solid_Highlight]'),className);
    }
  }
  const compiler=await compile('@import "tailwindcss";',{base:process.cwd(),onDependency(){}});
  const css=compiler.build([ancestor,nestedAncestor,subjectAttribute,filteredSubject,escaped,child]);
  for(const selector of ['.caller-scope &:before','[data-zone] &::before','&[data-zone]::before',
    '&:not([data-quiet])::before','.caller_scope &.item_alpha:before','& .child:before']){
    assert.ok(css.includes(selector+' {'),'real locked compiler retained selector '+selector);
  }
});

test('locked CSS preserves the 2%/20% polygon and paints the existing host focus edge without filling it',async()=>{
  const html=await render(<HoneyItem id="css">Open dossier</HoneyItem>,false);
  const classes=byId(html,'css').match(/class="([^"]+)"/)?.[1].split(/\s+/)??[];
  const paint=existsSync(cssPath)?readFileSync(cssPath,'utf8'):'';
  const compiler=await compile('@import "tailwindcss";\n'+paint,{base:process.cwd(),onDependency(){}});
  const css=optimize(compiler.build(classes),{}).code;
  assert.match(css,/--_hc-dd-outer:\s*2%\s+0,\s*100%\s+0,\s*100%\s+100%,\s*0\s+100%,\s*0\s+20%,\s*2%\s+0/);
  assert.match(css,/clip-path:\s*polygon\(evenodd,\s*var\(--_hc-dd-outer\)/);
  assert.match(css,/pointer-events:\s*none/);
  assert.match(css,/outline:\s*2px solid highlight/i,'keep forced native fallback when even-odd polygons are unavailable');
  assert.match(css,/background-color:\s*highlight/i);
  assert.match(css,/forced-color-adjust:\s*none/);
});
