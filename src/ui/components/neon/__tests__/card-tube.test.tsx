import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import PublicCard from '../../../handlers/card';
import { Card } from '../card';

const child=<button type="button" data-caller="yes">Neon panel content</button>;
const familyTube=/^shadow-\[.*var\(--ne-primary\).*\]$/;
const force='forced-colors:shadow-none';
const safe=['default','secondary','info','success','warning','destructive','neutral','inverse'] as const;
const translucent=['danger-soft','warning-soft','success-soft','unknown'] as const;
function classes(html:string) {
  const host=html.match(/<div\b[^>]*class="([^"]*)"[^>]*>/);
  assert.ok(host,html);
  return host[1].split(/\s+/);
}
function tube(html:string) {
  const matches=classes(html).filter(c=>familyTube.test(c));
  assert.equal(matches.length,1,html);
  return matches[0];
}
function native(html:string) {
  const tokens=classes(html);
  for(const name of ['rounded-none','border-2','border-[var(--ne-primary)]','bg-[var(--ne-bg)]','text-[var(--ne-text)]'])
    assert.ok(tokens.includes(name),html);
  assert.ok(html.includes('<button type="button" data-caller="yes">Neon panel content</button>'),html);
  assert.doesNotMatch(html,/clip-path|cyber-shape-frame|\bbefore:|\bafter:|\banimate-/);
}
const profiles={
  default:'shadow-[inset_0_0_6px_color-mix(in_srgb,transparent_80%,var(--ne-primary)),0_0_4px_var(--ne-primary),0_0_12px_color-mix(in_srgb,transparent_55%,var(--ne-primary)),0_0_24px_color-mix(in_srgb,transparent_80%,var(--ne-primary))]',
  solid:'shadow-[inset_0_0_6px_color-mix(in_srgb,transparent_70%,var(--ne-primary)),0_0_8px_var(--ne-primary),0_0_20px_color-mix(in_srgb,transparent_45%,var(--ne-primary)),0_0_40px_color-mix(in_srgb,transparent_80%,var(--ne-primary))]',
  outline:'shadow-[0_0_8px_color-mix(in_srgb,transparent_55%,var(--ne-primary)),0_0_20px_color-mix(in_srgb,transparent_82%,var(--ne-primary))]',
};

test('Neon Card material has a concentrated tube, inset and attenuated layers distinct from solid and outline', () => {
  for(const type of ['default','solid','outline'] as const) {
    const nativeProps={type,variant:'default'};
    for(const effects of [undefined,true,'on'] as const) {
      const html=renderToStaticMarkup(<Card {...nativeProps} effects={effects}>{child}</Card>);
      native(html);assert.equal(tube(html),profiles[type]);assert.ok(classes(html).includes(force),html);
      assert.match(html,new RegExp('type="'+type+'"'));
    }
    for(const effects of [false,'off'] as const) {
      const html=renderToStaticMarkup(<Card {...nativeProps} effects={effects}>{child}</Card>);
      native(html);assert.ok(!classes(html).some(c=>familyTube.test(c)),html);
      assert.ok(!classes(html).includes(force),html);
    }
  }
  assert.equal(tube(renderToStaticMarkup(<Card>{child}</Card>)),profiles.default);
  assert.equal(tube(renderToStaticMarkup(<Card {...{type:'ghost'}}>{child}</Card>)),'shadow-[0_0_20px_var(--ne-primary)]');
});

test('Neon Card caller utility or inline shadows retain their original classes, native edge and background', () => {
  for(const type of ['default','solid','outline'] as const) {
    const nativeProps={type,variant:'default'};
    const plain=renderToStaticMarkup(<Card {...nativeProps} className="pr-2 pr-5 shadow-none focus-visible:ring-2">{child}</Card>);
    native(plain);
    assert.ok(classes(plain).join(' ').endsWith('pr-2 pr-5 shadow-none focus-visible:ring-2'),plain);
    assert.ok(!classes(plain).some(c=>familyTube.test(c)),plain);
    const inline=renderToStaticMarkup(<Card {...nativeProps}
      className="pr-2 pr-5 shadow-[0_1px_2px_black] relative"
      style={{boxShadow:'0 1px 2px black',backgroundImage:'linear-gradient(red,blue)',backgroundSize:'15px 17px'}}>{child}</Card>);
    native(inline);
    assert.ok(classes(inline).join(' ').endsWith('pr-2 pr-5 shadow-[0_1px_2px_black] relative'),inline);
    assert.ok(!classes(inline).some(c=>familyTube.test(c)),inline);
    assert.match(inline,/style="box-shadow:0 1px 2px black;background-image:linear-gradient\(red,blue\);background-size:15px 17px"/);
    const forced=renderToStaticMarkup(<Card {...nativeProps} className="forced-colors:shadow-[0_1px_2px_black]">{child}</Card>);
    assert.equal(tube(forced),profiles[type]);
    assert.ok(classes(forced).includes('forced-colors:shadow-[0_1px_2px_black]'));
    assert.ok(!classes(forced).includes(force),forced);
  }
});

test('actual public Neon dispatcher keeps the tube static and avoids inward paint on translucent or unknown semantic pairs', {timeout:30_000}, async () => {
  for(const type of ['default','solid','outline'] as const) {
    for(const variant of ['default',...translucent] as const) {
      const on=await renderPipeableToString(<PublicCard version="neon" type={type} variant={variant} effects="on">{child}</PublicCard>,renderToPipeableStream);
      native(on);assert.doesNotMatch(on,/Failed to load card/);
      const expected=variant==='default'||type==='outline'?profiles[type]:profiles[type].replace(/^shadow-\[inset_[^,]+,[^,]+,[^,]+\),/,'shadow-[');
      // Remove exactly the first inset layer, whose color-mix itself contains two commas.
      assert.equal(tube(on),expected,on);
      if(variant!=='default') assert.doesNotMatch(tube(on),/inset_/);
      const off=await renderPipeableToString(<PublicCard version="neon" type={type} variant={variant} effects="off">{child}</PublicCard>,renderToPipeableStream);
      native(off);assert.ok(!classes(off).some(c=>familyTube.test(c)),off);
    }
  }
});

test('locked Tailwind emits the actual composed inset/outer glow and native focus-ring shadow composition', async () => {
  const tokens=new Set<string>();
  for(const type of ['default','solid','outline'] as const) for(const variant of ['default','danger-soft'] as const) {
    const html=renderToStaticMarkup(<Card {...{type,variant}}>{child}</Card>);
    classes(html).filter(c=>familyTube.test(c)||c===force).forEach(c=>tokens.add(c));
  }
  assert.equal([...tokens].filter(c=>familyTube.test(c)).length,5);
  const css=(await compile('@tailwind utilities;')).build([...tokens]);
  const normalized=css.replace(/,\s*/g,',');
  for(const profile of [profiles.default,profiles.solid,profiles.outline]) {
    const expected=profile.slice('shadow-['.length,-1).replaceAll('_',' ');
    // Tailwind inserts --tw-shadow-color around each color, so separately
    // check each geometry and the exact attenuation terms.
    assert.ok(normalized.includes(expected.match(/(?:inset )?0 0 \d+px/)![0]),css);
  }
  for(const n of [4,8,12,20,24,40]) assert.match(css,new RegExp('0 0 '+n+'px'));
  for(const percent of [80,70,55,45,82]) assert.match(normalized,new RegExp('color-mix\\(in srgb,transparent '+percent+'%,var\\(--ne-primary\\)\\)'));
  assert.match(css,/inset 0 0 6px/);
  assert.match(css,/box-shadow: [^;]*var\(--tw-ring-shadow\), var\(--tw-shadow\);/);
  assert.match(css,/@media \(forced-colors: active\)/);
  assert.match(css,/--tw-shadow: 0 0 #0000;/);
});

type RGB=[number,number,number];
function rgb(value:string):RGB {
  assert.match(value,/^#[0-9a-f]{6}$/i);
  return [1,3,5].map(start=>parseInt(value.slice(start,start+2),16)/255) as RGB;
}
const lum=(c:RGB)=>c.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const ratio=(a:RGB,b:RGB)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const composite=(a:RGB,b:RGB,alpha:number)=>a.map((v,i)=>v*(1-alpha)+b[i]*alpha) as RGB;

test('actual provider Neon text remains at least 4.5:1 on safe opaque surfaces at maximum inset light; prior bright pairs unchanged', () => {
  for(const variant of safe) {
    const values=createVariantCssVariables(variant,'neon');
    const surface=rgb(values['--ne-bg']),ink=rgb(values['--ne-text']),tubeColor=rgb(values['--ne-primary']);
    for(const type of ['default','solid'] as const) {
      const t=tube(renderToStaticMarkup(<Card {...{type,variant}}>{child}</Card>));
      const inset=t.match(/inset_0_0_6px_color-mix\(in_srgb,transparent_(\d+)%,var\(--ne-primary\)\)/);
      assert.ok(inset,t);
      const alpha=1-Number(inset[1])/100;
      assert.ok(ratio(composite(surface,tubeColor,alpha),ink)>=4.5,variant+' '+type);
      assert.ok(ratio(surface,ink)>=4.5,variant);
    }
  }
  for(const variant of ['primary','accent'] as const) {
    const values=createVariantCssVariables(variant,'neon');
    assert.equal(values['--ne-bg'],values['--ne-primary'],variant);
    assert.ok(ratio(rgb(values['--ne-bg']),rgb(values['--ne-text']))<4.5,
      'Do not claim the existing nonqualifying pair is repaired');
  }
});
