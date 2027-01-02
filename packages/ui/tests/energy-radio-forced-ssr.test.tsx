import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { RadioGroup as NativeRoot, RadioGroupItem as Native } from '../../../src/ui/components/energy-shield/radio-group';
import { RadioGroup as PublicRoot, RadioGroupItem as Public } from '../../../src/ui/handlers/radio-group';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

type Props = Omit<React.ComponentProps<typeof Public>, 'effects'> & { visualType?: string; effects?: 'on'|'off' };
const groupProps = { defaultValue:'first', name:'energy-choice', required:true, orientation:'vertical' as const };
const markup = (props:Props, children?:React.ReactNode) => Promise.all([
  Promise.resolve().then(() => renderToStaticMarkup(<NativeRoot {...groupProps}><Native {...props} value="first">{children}</Native></NativeRoot>)),
  renderPipeableToString(<PublicRoot {...groupProps} version="energy-shield"><Public {...props} value="first">{children}</Public></PublicRoot>,
    renderToPipeableStream,30_000,'Energy radio SSR did not settle'),
]);
const button=(html:string)=>{const node=html.match(/<button\b[^>]*role="radio"[^>]*>/)?.[0];assert.ok(node,'genuine native checked radio BUTTON');return node;};
const classList=(tag:string)=>(tag.match(/class="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/).filter(Boolean);
const mark=(html:string)=>{const node=html.match(/<div\b[^>]*class="[^"]*h-2\.5[^"]*w-2\.5[^"]*"[^>]*>/)?.[0];assert.ok(node,'authored native 10px square checked mark');return node;};
const forced=(html:string)=>classList(button(html)).some(c=>/^forced-colors:.*outline/.test(c))&&classList(mark(html)).some(c=>/^forced-colors:.*ButtonText/.test(c));
const oldGeometry=(html:string,type='button')=>{
  const view=button(html),classes=classList(view);
  assert.match(view,new RegExp('type="'+type+'"'));
  assert.match(view,/aria-checked="true"/);
  assert.match(view,/data-state="checked"/);
  assert.ok(['aspect-square','h-4','w-4','border','border-[var(--es-plasma-1)]','text-[var(--es-plasma-1)]','ring-offset-[var(--es-bg)]','focus-visible:ring-2','focus-visible:ring-[var(--es-plasma-1)]','focus-visible:ring-offset-2'].every(c=>classes.includes(c)));
  assert.ok(['h-2.5','w-2.5','bg-current'].every(c=>classList(mark(html)).includes(c)));
  assert.match(html,/type="radio"[^>]*name="energy-choice"[^>]*checked=""/);
};

test('native stock Energy Radio retains exact ordinary square and form but gains forced focus and mark',async()=>{
  for(const type of [undefined,'button','submit','reset'] as const){
    for(const html of await markup({...(type?{type}:{}),value:'first'})){
      oldGeometry(html,type);
      assert.ok(forced(html),'stock native forced focus and independent selected mark are authored');
      assert.doesNotMatch(button(html),/__ariseEnergyRadioNativeTypeDefault/);
    }
  }
  for(const html of await markup({value:'first',uiType:'default',type:'button',effects:'off'})){
    oldGeometry(html);assert.ok(forced(html));
  }
});

test('generic Energy caller layout and passive pseudo styles do not disable the stock forced witness',async()=>{
  for(const html of await markup({value:'first',className:'mt-2 h-4 text-sm text-center [&>span]:block before:[background-color:red] after:[outline-color:red] before:[filter:invert(1)] after:mix-blend-difference',
    title:'native choice',style:{marginTop:7},'data-testid':'energy-layout'} as Props)){
    assert.ok(forced(html));
    assert.match(button(html),/margin-top:7px/);
    assert.match(button(html),/title="native choice"/);
    assert.match(button(html),/data-testid="energy-layout"/);
  }
});

test('explicit Energy caller paint, arbitrary host or descendant ownership, and inline tokens retain legacy skin',async()=>{
  const callerClasses=[
    'focus-visible:outline-red-500','forced-colors:[forced-color-adjust:none]','text-red-500','border-[red]',
    '[&>span>div]:bg-[CanvasText]','[&>span]:[color:red]','[@supports(display:grid)]:[outline-style:dashed]',
    'hover:[--es-plasma-1:#123456]','[&:focus-visible]:[outline-offset:5px]',
    'forced-colors:invert','forced-colors:brightness-50','forced-colors:drop-shadow-lg','forced-colors:[filter:invert(1)]',
    '[&>span>div]:mix-blend-difference','[mix-blend-mode:difference]','forced-colors:filter-none','-hue-rotate-90','backdrop-blur-sm',
  ];
  for(const className of callerClasses)for(const html of await markup({value:'first',className})){
    assert.ok(!forced(html));assert.ok(classList(button(html)).includes(className));assert.ok(classList(button(html)).includes('focus:outline-none'));
  }
  for(const style of [{outlineColor:'red'},{forcedColorAdjust:'none'},{background:'red'},{'--es-plasma-1':'#123456'},{filter:'invert(1)'},{WebkitFilter:'invert(1)'},{mixBlendMode:'difference'},{backdropFilter:'blur(2px)'}] as React.CSSProperties[]){
    for(const html of await markup({value:'first',style}))assert.ok(!forced(html));
  }
});

test('Energy explicit visual aliases, special variants, role and Slot stay on the original branch',async()=>{
  for(const props of [{uiType:'outline'},{type:'button',uiType:'button'},{type:'submit',visualType:'outline'},
    {variant:'success-soft'},{variant:'custom'},{role:'switch'}] as Props[]){
    for(const html of await markup({...props,value:'first'})){
      assert.doesNotMatch(html,/forced-colors:.*?outline/);
      assert.match(html,/focus:outline-none/);
    }
  }
  for(const html of await markup({value:'first',asChild:true},<button type="button" data-energy-slot="true">Slot</button>)){
    assert.match(html,/data-energy-slot="true"/);assert.doesNotMatch(html,/forced-colors:.*?outline|h-2\.5 w-2\.5 bg-current/);
  }
});

test('Energy raw conflict retains original native error boundary without creating a new raw path',async()=>{
  const raw={value:'first',dangerouslySetInnerHTML:{__html:'<b>Raw</b>'}};
  assert.throws(()=>renderToStaticMarkup(<NativeRoot {...groupProps}><Native {...raw}/></NativeRoot>),/Can only set one of/);
  await assert.rejects(renderPipeableToString(<PublicRoot {...groupProps} version="energy-shield"><Public {...raw}/></PublicRoot>,
    renderToPipeableStream,30_000,'Energy raw conflict did not settle'),/Can only set one of/);
});

test('locked compiler proves native Energy forced outline system role, mark role and caller target distinctions',async()=>{
  const html=(await markup({value:'first'}))[0];
  const utility=[...new Set([...classList(button(html)),...classList(mark(html)),
    'mt-2','text-sm','text-center','[&>span]:block','before:[background-color:red]','after:[outline-color:red]',
    'focus-visible:outline-red-500','forced-colors:[forced-color-adjust:none]','[&>span>div]:bg-[CanvasText]','hover:[--es-plasma-1:#123456]','text-red-500','text-[length:14px]',
    '[&>span]:[color:red]','[@supports(display:grid)]:[outline-style:dashed]','[&:focus-visible]:[outline-offset:5px]',
    'forced-colors:invert','forced-colors:brightness-50','forced-colors:drop-shadow-lg','forced-colors:[filter:invert(1)]',
    '[&>span>div]:mix-blend-difference','[mix-blend-mode:difference]','before:[filter:invert(1)]','after:mix-blend-difference','-hue-rotate-90','backdrop-blur-sm'])];
  const req=createRequire(import.meta.url);
  const css=(await compile(readFileSync(req.resolve('tailwindcss/theme.css'),'utf8')+'\n@tailwind utilities;')).build(utility);
  assert.match(css,/forced-colors: active[\s\S]*?:where\(&:focus-visible\)[\s\S]*?outline-(?:color|style|width|offset):/);
  assert.match(css,/outline-color:\s*Highlight/);
  assert.match(css,/outline-style:\s*solid/);
  assert.match(css,/outline-width:\s*2px/);
  assert.match(css,/outline-offset:\s*2px/);
  assert.match(css,/background-color:\s*ButtonText/);
  assert.match(css,/forced-color-adjust:\s*none/);
  assert.match(css,/&>span>div\s*\{\s*background-color:\s*CanvasText/);
  assert.match(css,/&>span\s*\{\s*color:\s*red/);
  assert.match(css,/&::before[\s\S]*?background-color:\s*red/);
  assert.match(css,/&::after[\s\S]*?outline-color:\s*red/);
  assert.match(css,/&:focus-visible\s*\{\s*outline-offset:\s*5px/);
  assert.match(css,/@media \(forced-colors:\s*none\)[\s\S]*?&:focus[\s\S]*?outline-style:\s*none/);
  assert.match(css,/\.text-sm\s*\{\s*font-size:/);
  assert.match(css,/\.text-red-500\s*\{\s*color:/);
  assert.match(css,/--es-plasma-1:\s*#123456/);
  assert.match(css,/forced-colors: active[\s\S]*?--tw-invert:\s*invert\(100%\)/);
  assert.match(css,/--tw-brightness:\s*brightness\(50%\)/);
  assert.match(css,/--tw-drop-shadow:/);
  assert.match(css,/filter:\s*invert\(1\)/);
  assert.match(css,/&>span>div\s*\{\s*mix-blend-mode:\s*difference/);
  assert.match(css,/&::before[\s\S]*?filter:\s*invert\(1\)/);
  assert.match(css,/&::after[\s\S]*?mix-blend-mode:\s*difference/);
  assert.match(css,/--tw-hue-rotate:\s*hue-rotate\(calc\(90deg \* -1\)\)/);
  assert.match(css,/--tw-backdrop-blur:\s*blur\(/);
});
