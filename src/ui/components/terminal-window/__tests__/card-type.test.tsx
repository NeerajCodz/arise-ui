import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { Card } from '../card';

const visualTypes=['default','solid','outline','ghost','inverse'] as const;
type VisualType=typeof visualTypes[number];
const paint:Record<VisualType,string>={
  default:'bg-[var(--tm-bg)] border-[var(--tm-phosphor)] text-[var(--tm-phosphor)]',
  solid:'bg-[var(--tm-phosphor)]/10 border-[var(--tm-phosphor)] text-[var(--tm-phosphor)]',
  outline:'bg-transparent border-[var(--tm-phosphor)] text-[var(--tm-phosphor)] border-dashed',
  ghost:'bg-transparent border-transparent text-[var(--tm-phosphor)]',
  inverse:'bg-[var(--tm-phosphor)] text-[var(--tm-bg)] border-[var(--tm-phosphor)]',
};
const native='rounded-none border-2 shadow-[0_0_10px_rgba(0,0,0,0.5)]';
const children=<><input type="text" defaultValue="native"/><button type="button">Action</button></>;
const classValue=(markup:string)=>markup.match(/\bclass="([^"]*)"/)?.[1]??'';
const assertPaint=(markup:string,type:VisualType)=>{
  const classes=classValue(markup);assert.ok(classes.includes(native),classes);assert.ok(classes.includes(paint[type]),classes);
  // A visually different legacy fill or outline class must not also leak in.
  for(const other of visualTypes.filter(v=>v!==type))if(!paint[type].includes(paint[other]))assert.ok(!classes.includes(paint[other]),classes);
};

test('Terminal explicit canonical visual types win over a conflicting legacy variant on the same native Card',()=>{
  for(const type of visualTypes)for(const effects of ['on','off'] as const){
    const variant=type==='outline'?'solid':'outline';
    const html=renderToStaticMarkup(<Card type={type} variant={variant} effects={effects} data-terminal-probe="native">{children}</Card>);
    assertPaint(html,type);assert.match(html,new RegExp('data-type="'+type+'"'));assert.match(html,/data-terminal-probe="native"/);
    assert.equal(classValue(html).includes('after:pointer-events-none'),effects==='on');
    assert.match(html,/<input type="text" value="native"\/>/);assert.match(html,/<button type="button">Action<\/button>/);
  }
  // Unsupported structural types retain their family fallback, not a legacy
  // variant chosen in place of the explicitly requested canonical type.
  const other=renderToStaticMarkup(<Card type="contrast" variant="outline" effects="off">Native</Card>);
  assertPaint(other,'default');assert.match(other,/data-type="contrast"/);
});

test('direct legacy Terminal variant-only visual calls retain their exact old native classes and data-type contract',()=>{
  for(const variant of visualTypes){
    const html=renderToStaticMarkup(<Card variant={variant} effects="off">Native</Card>);
    assert.equal(classValue(html),native+' '+paint[variant]);assert.match(html,/data-type="default"/);assert.doesNotMatch(html,/data-variant=/);
  }
  assert.equal(classValue(renderToStaticMarkup(<Card effects="off">Native</Card>)),native+' '+paint.default);
});

test('actual public Terminal Card canonical type is independent of the semantic variant and effects preference',async()=>{
  for(const type of ['default','solid','outline'] as const)for(const variant of ['default','neutral','inverse'] as const)for(const effects of ['on','off'] as const){
    const html=await renderPipeableToString(<PublicCard version="terminal-window" type={type} variant={variant} effects={effects}>{children}</PublicCard>,renderToPipeableStream);
    assertPaint(html,type);assert.match(html,new RegExp('data-type="'+type+'"'));assert.equal(classValue(html).includes('after:pointer-events-none'),effects==='on');
    assert.match(html,/<button type="button">Action<\/button>/);assert.doesNotMatch(html,/Failed to load card/);
  }
});

test('Terminal native caller style, Slot markup, ordinary children and ref forwarding survive type routing',()=>{
  const style={backgroundColor:'rgb(12, 34, 56)',borderStyle:'double',borderWidth:4,clipPath:'none'};
  const html=renderToStaticMarkup(<Card type="outline" effects="off" className="caller-class" style={style} role="group" tabIndex={0}>{children}</Card>);
  assertPaint(html,'outline');assert.match(html,/caller-class/);assert.match(html,/role="group" tabindex="0"/);
  assert.match(html,/style="background-color:rgb\(12, 34, 56\);border-style:double;border-width:4px;clip-path:none"/);
  const section=<section className="child-class" data-owner="caller">{children}</section>;
  const slot=renderToStaticMarkup(<Card asChild type="solid" effects="off" className="caller-class" style={style}>{section}</Card>);
  assert.match(slot,/^<section\b/);assertPaint(slot,'solid');assert.match(slot,/data-owner="caller"/);assert.match(slot,/caller-class child-class/);
  assert.match(slot,/style="background-color:rgb\(12, 34, 56\);border-style:double;border-width:4px;clip-path:none"/);
  assert.equal((slot.match(/<section\b/g)||[]).length,1);assert.doesNotMatch(slot,/^<div/);
  const raw=renderToStaticMarkup(<Card type="outline" effects="off" dangerouslySetInnerHTML={{__html:'<p>Raw caller content</p>'}}/>);
  assert.match(raw,/<p>Raw caller content<\/p>/);
  const ref=React.createRef<HTMLDivElement>();
  type BaseProps={ref:React.Ref<HTMLDivElement>;children?:React.ReactNode;type?:VisualType;asChild?:boolean;style?:React.CSSProperties};
  const render=(Card as unknown as {render(props:React.ComponentProps<typeof Card>,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<BaseProps>}).render;
  for(const type of ['default','outline','solid'] as const){
    const node=render({type,children:section,asChild:true,style},ref);
    assert.equal(node.props.ref,ref);assert.equal(node.props.children,section);assert.equal(node.props.type,type);assert.equal(node.props.asChild,true);assert.equal(node.props.style,style);
  }
});

test('locked Tailwind yields three existing Terminal structural paints with a real native 2px edge',async()=>{
  const classes=visualTypes.flatMap(type=>classValue(renderToStaticMarkup(<Card type={type} effects="off">Native</Card>)).split(' '));
  const css=(await compile('@tailwind utilities;')).build(classes).replace(/\s+/g,' ');
  assert.match(css,/border-width: 2px/);assert.match(css,/border-style: dashed/);assert.match(css,/border-radius: 0/);
  assert.match(css,/background-color: var\(--tm-bg\)/);assert.match(css,/background-color: transparent/);
  assert.match(css,/background-color: color-mix\(in oklab, var\(--tm-phosphor\) 10%, transparent\)/);
});

test('known default Terminal phosphor is readable on its actual provider surface and default gallery outline/solid backing',()=>{
  const t=createVariantCssVariables('default','terminal-window');assert.equal(t['--tm-phosphor'],'hsl(135 100% 60%)');
  const ink=[.2,1,.4],parseHex=(s:string)=>{assert.match(s,/^#[0-9a-f]{6}$/i);return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);};
  const backdrop=parseHex('#19313b'),fill=parseHex(t['--tm-bg']);
  const solid=ink.map((v,i)=>v*.1+backdrop[i]*.9);
  const lum=(v:number[])=>v.reduce((n,x,i)=>n+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
  const ratio=(a:number[],b:number[])=>{const l=[lum(a),lum(b)];return (Math.max(...l)+.05)/(Math.min(...l)+.05);};
  assert.ok([fill,backdrop,solid].every(surface=>ratio(ink,surface)>=4.5),'known default surfaces only; no claim about arbitrary caller backdrops or other roles');
});
