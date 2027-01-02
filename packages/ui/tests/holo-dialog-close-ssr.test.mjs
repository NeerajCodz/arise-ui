import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Radix from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogOverlay, DialogContent, DialogClose } from '../../../src/ui/components/holo-frame/dialog.tsx';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider.tsx';
import { getVersionCssVariables } from '../../../src/ui/core/version-token-loader.ts';
import { VARIANTS, VERSIONS } from '../../../src/ui/types/common.ts';

const h=React.createElement;
const attr=(tag,name)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const stockFocusTokens=[
 ['focus-visible:opacity-100',/opacity:\s*(?:100%|1);/],
 ['focus-visible:transition-none',/transition-property:\s*none;/],
 ['motion-reduce:transition-none',/transition-property:\s*none;/],
 ['focus-visible:outline-solid',/outline-style:\s*solid;/],
 ['focus-visible:outline-2',/outline-width:\s*2px;/],
 ['focus-visible:outline-offset-2',/outline-offset:\s*2px;/],
 ['focus-visible:[outline-color:var(--hf-dialog-close-focus,var(--hf-bg))]',/outline-color:\s*var\(--hf-dialog-close-focus,\s*var\(--hf-bg\)\);/],
 ['forced-colors:focus-visible:[outline-color:Highlight]',/outline-color:\s*Highlight;/i],
];
function familyTree(props={}) {
 const ref=React.createRef();
 const leaf=DialogContent;
 // Radix Portal intentionally emits nothing during server mount. Inspect the
 // actual hook-free forwardRef family element, then render its exact native
 // built-in Close under the real Radix Root; never mock Portal/Close.
 const portal=leaf.render({...props,children:h('p',null,'caller content')},ref);
 assert.equal(portal.type,DialogPortal);
 const children=React.Children.toArray(portal.props.children);
 assert.equal(children.length,2);
 assert.equal(children[0].type,DialogOverlay);
 const content=children[1];
 assert.equal(content.type,Radix.Content);
 assert.equal(content.props.ref,ref);
 const body=React.Children.toArray(content.props.children);
 assert.equal(body.length,2);
 assert.equal(body[0].type,'p');
 assert.equal(body[1].type,DialogClose);
 assert.equal(DialogClose,Radix.Close);
 return {content,close:body[1]};
}
const markup=close=>renderToStaticMarkup(h(Dialog,{open:true},close));
const compileToken=async token=>(await compile('@tailwind utilities;')).build([token]);

test('actual Holo family-owned Radix Close stays a native named button and emits real focus utility declarations',async()=>{
 for(const effects of ['on','off']){
  const {close}=familyTree({effects});
  const html=markup(close);
  const buttons=[...html.matchAll(/<button\b[^>]*>/g)];
  assert.equal(buttons.length,1);
  assert.equal(attr(buttons[0][0],'type'),'button');
  assert.match(html,/<span class="sr-only">Close<\/span>/);
  const tokens=attr(buttons[0][0],'class').split(/\s+/);
  for(const [token,decl] of stockFocusTokens){
   assert.ok(tokens.includes(token),'actual stock Close lacks '+token);
   const css=await compileToken(token);
   assert.match(css,decl);assert.doesNotMatch(css,/!important/);
   if(token.includes('focus-visible:'))assert.match(css,/:focus-visible\s*\{/);
   if(token.startsWith('forced-colors:'))assert.match(css,/@media\s*\(forced-colors:\s*active\)/);
   if(token.startsWith('motion-reduce:'))assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  }
  assert(!tokens.includes('focus:outline-none'));
 }
});

test('Holo content keeps caller style, class, children, ref and the public native Close Slot',async()=>{
 const callerStyle={maxWidth:300,'--hf-dialog-close-focus':'rebeccapurple',outlineOffset:7};
 const callerClass='caller-modal [&>button]:focus-visible:[outline-color:rebeccapurple]';
 const {content}=familyTree({className:callerClass,style:callerStyle});
 assert.strictEqual(content.props.style,callerStyle);
 assert.match(content.props.className,/\bcaller-modal\b/);
 const callerToken='[&>button]:focus-visible:[outline-color:rebeccapurple]';
 assert(content.props.className.split(/\s+/).includes(callerToken));
 const css=await compileToken(callerToken);
 assert.match(css,/>\s*button/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/outline-color:\s*rebeccapurple;/);
 assert.doesNotMatch(css,/!important/);
 const simple=markup(h(DialogClose,{asChild:true},h('button',{id:'explicit-close',style:{outlineColor:'purple'},className:'caller-close'},'Caller Close')));
 const root=simple.match(/<button\b[^>]*>/)?.[0];
 assert(root);
 assert.equal(attr(root,'id'),'explicit-close');assert.equal(attr(root,'type'),'button');
 assert.match(root,/class="caller-close"/);assert.match(root,/outline-color:purple/);
 assert.doesNotMatch(simple,/hf-dialog-close-focus|focus-visible:outline-2|sr-only/);
 assert.equal((simple.match(/<button\b/g)??[]).length,1);
});

function rgba(value) {
  const hex=/^#([0-9a-f]{6})$/i.exec(value);
  if(hex){return [0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16)/255).concat(1);}
  const hsl=/^hsl\((-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\)$/.exec(value);
  if(hsl){const [h,s,l]=hsl.slice(1).map(Number);const a=(s/100)*Math.min(l/100,1-l/100);const f=n=>{const k=(n+h/30)%12;return l/100-a*Math.max(-1,Math.min(k-3,9-k,1));};return [f(0),f(8),f(4),1];}
  const rgb=/^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+(?:\.\d+)?)\s*\)$/.exec(value);
  if(rgb){return rgb.slice(1,4).map(n=>Number(n)/255).concat(Number(rgb[4]));}
  throw new Error('unmodeled paint '+value);
}
function lum(rgb){return rgb.slice(0,3).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);}
function composite(fg,bg){return fg.slice(0,3).map((channel,i)=>channel*fg[3]+bg[i]*(1-fg[3]));}
const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
function guaranteedStockContrast(focus,surface) {
  const f=rgba(focus), b=rgba(surface);assert.equal(f[3],1,'focus role must be opaque');
  // Settled stock overlaid modal: bg-black/80 paints the entire page
  // behind the dialog. Source-over of any ordinary SDR 0-1 pixel through
  // opaque black at alpha .8 is bounded componentwise by [0, .2].
  // The transparent surface channels are affine in that backing. Luminance
  // is monotone in each channel; the two corners bound *all* backing values.
  const lo=lum(composite(b,[0,0,0])),hi=lum(composite(b,[.2,.2,.2]));const l=lum(f);
  if (l>=lo && l<=hi) return 1;
  return Math.min(ratio(l,lo),ratio(l,hi));
}


test('only Holo stock Close gains a palette role; actual primary uses the paired neutral',()=>{
 const ordinary=createVariantCssVariables('default','holo-frame');
 assert.equal(ordinary['--hf-dialog-close-focus'],ordinary['--hf-text']);
 const primary=createVariantCssVariables('primary','holo-frame');
 assert.equal(primary['--hf-surface'],'#06b6d4');
 assert.equal(primary['--hf-dialog-close-focus'],'#000000');
 assert.equal(getVersionCssVariables('holo-frame')['--hf-bg'],'hsl(225 50% 3%)');
 for(const variant of VARIANTS){
  const vars=createVariantCssVariables(variant,'holo-frame');
  assert(guaranteedStockContrast(vars['--hf-dialog-close-focus'],vars['--hf-surface'])>=3,variant);
  for(const version of VERSIONS)if(version!=='holo-frame')assert(!('--hf-dialog-close-focus' in createVariantCssVariables(variant,version)),version+' '+variant);
 }
 const raw=getVersionCssVariables('holo-frame');
 assert(guaranteedStockContrast(raw['--hf-bg'],raw['--hf-surface'])>=3,'structural fallback');
 assert(guaranteedStockContrast(raw['--hf-text'],raw['--hf-surface'])<3,'do not borrow unqualified raw text');
 assert(guaranteedStockContrast(primary['--hf-text'],primary['--hf-surface'])<3,'do not borrow unqualified primary text');
});
