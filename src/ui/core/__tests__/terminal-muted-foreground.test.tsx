import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from 'tailwindcss';
import { renderToPipeableStream } from 'react-dom/server';
import type { CSSProperties, ReactElement } from 'react';
import Button from '../../handlers/button';
import Tabs from '../../handlers/tabs';
import { ColorProvider } from '../../providers/ColorProvider';
import { useColors } from '../../hooks/useColorTheme';
import { VariantStyleProvider } from '../variant-style-provider';
import { renderPipeableToString } from './render-pipeable';

const render = (element: ReactElement) => renderPipeableToString(element, renderToPipeableStream);
const tag = (html: string, id: string) => {
  const hosts = [...html.matchAll(/<[\w-]+\b[^>]+>/g)].map(m => m[0])
    .filter(t => t.includes('id="' + id + '"'));
  assert.equal(hosts.length, 1, id);
  return hosts[0];
};
const classes = (html: string, id: string) => {
  const value = tag(html, id).match(/\bclass="([^"]*)"/)?.[1];
  assert.ok(value, id);
  return value.replaceAll('&amp;','&').split(/\s+/);
};
const cssOf = async (candidates: string[]) => (await compile('@tailwind utilities;')).build(candidates);
const tokens = (markup: string) => Object.fromEntries([...markup.matchAll(/(--tm-[\w-]+):([^;"]+)/g)]
  .map(([, key, value]) => [key, value]));
type RGB = [number,number,number];
function rgb(color: string): RGB {
  if (/^#[0-9a-f]{6}$/i.test(color)) return [1,3,5].map(i => parseInt(color.slice(i,i+2),16)/255) as RGB;
  const m = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(color);
  assert.ok(m, 'expected opaque CSS color: ' + color);
  const [h,s,l] = m.slice(1).map(Number);
  const c = (1-Math.abs(2*l/100-1))*s/100, x = c*(1-Math.abs((h/60)%2-1)), a = l/100-c/2;
  return (h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x]).map(v=>v+a) as RGB;
}
function luminance(rgb: RGB) {
  return rgb.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
}
function stripeContrast(ink: RGB, backing: RGB, overlays: number) {
  // Each real black 20% scanline covers both glyph and adjacent same-row
  // background. Two overlapping list/trigger stripes multiply the attenuation.
  const shade = (color: RGB) => color.map(v=>v*.8**overlays) as RGB;
  const a = luminance(shade(ink)), b = luminance(shade(backing));
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
function compiledRole(css: string, property: 'color'|'background-color') {
  const matches = [...css.matchAll(new RegExp('(?:^|\\s|;)'+property+': var\\((--tm-[\\w-]+)\\);','g'))];
  assert.equal(matches.length, 1, css);
  return matches[0][1];
}
const colorCandidates = (items: string[]) => items.filter(c => c.startsWith('text-[') || c.startsWith('[:where(&)]:text-['));
async function stripeCount(items: string[]) {
  const css = await cssOf(items.filter(c=>c.startsWith('after:bg-[')));
  if (!items.some(c=>c.startsWith('after:bg-['))) return 0;
  assert.match(css,/background-image: repeating-linear-gradient\(0deg,transparent,transparent 2px,rgba\(0,0,0,0\.2\) 2px,rgba\(0,0,0,0\.2\) 4px\);/);
  return 1;
}
function RootTokenScope({children}: {children: ReactElement}) {
  const {variables} = useColors();
  // SSR probe for the same complete namespaced values ColorProvider writes to
  // documentElement on mount, not a hand-authored test palette.
  return <section id="root-token-scope" style={variables as CSSProperties}>{children}</section>;
}
function Controls({effects}: {effects: 'on'|'off'}) {
  return <section style={{backgroundColor:'var(--tm-bg)'}}>
    <Button version="terminal-window" uiType="ghost" effects={effects} id="ghost">Recall</Button>
    <Tabs version="terminal-window" effects={effects} defaultValue="a">
      <Tabs.List id="list">
        <Tabs.Trigger id="active" value="a">Current</Tabs.Trigger>
        <Tabs.Trigger id="inactive" value="b">Available</Tabs.Trigger>
        <Tabs.Trigger id="disabled" value="c" disabled>Blocked</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="a">Current pane</Tabs.Content>
      <Tabs.Content value="b">Available pane</Tabs.Content>
    </Tabs>
  </section>;
}
test('public Terminal enabled ghost and inactive tab ink remains readable through actual CRT stripes', async () => {
  const failures: string[] = [];
  for (const scope of ['cyan','dark','gallery'] as const) for (const effects of ['on','off'] as const) {
    const controls = <Controls effects={effects}/>;
    const html = await render(scope==='gallery'
      ? <VariantStyleProvider variant="default" version="terminal-window">{controls}</VariantStyleProvider>
      : <ColorProvider defaultTheme={scope}><RootTokenScope>{controls}</RootTokenScope></ColorProvider>);
    const vars = tokens(html);
    // Decorative dim token stays dark; do not brighten the Badge/title role.
    assert.equal(vars['--tm-phosphor-dim'],'hsl(141 68% 16%)');
    const ghost = classes(html,'ghost'), list = classes(html,'list'), inactive = classes(html,'inactive'), active = classes(html,'active');
    assert.match(tag(html,'ghost'), /^<button\b.*\btype="button"/);
    assert.match(tag(html,'list'), /\brole="tablist"/);
    assert.match(tag(html,'inactive'), /\brole="tab"/);
    assert.match(tag(html,'inactive'), /\baria-selected="false"/);
    assert.match(tag(html,'active'), /\baria-selected="true"/);
    assert.match(tag(html,'disabled'), /\bdisabled=""/);
    assert.equal(colorCandidates(inactive).length,0,'inactive label inherits list ink');
    const listFill = compiledRole(await cssOf(list.filter(c=>c.startsWith('bg-['))), 'background-color');
    assert.equal(listFill,'--tm-bg');
    assert.ok(ghost.includes('bg-transparent'),'ghost backing is the explicit containing surface');
    const ghostInk = compiledRole(await cssOf(colorCandidates(ghost)), 'color');
    const inactiveInk = compiledRole(await cssOf(colorCandidates(list)), 'color');
    const activeInk = compiledRole(await cssOf(active.filter(c=>c.startsWith('data-[state=active]:text-'))),'color');
    const activeFill = compiledRole(await cssOf(active.filter(c=>c.startsWith('data-[state=active]:bg-'))),'background-color');
    assert.equal(activeInk,'--tm-bg'); assert.equal(activeFill,'--tm-phosphor');
    const ghostStripes = await stripeCount(ghost), listStripes = await stripeCount(list), triggerStripes = await stripeCount(inactive);
    assert.equal(ghostStripes,effects==='on'?1:0); assert.equal(listStripes,effects==='on'?1:0); assert.equal(triggerStripes,effects==='on'?1:0);
    for (const [role,ink,backing,stripes] of [
      ['ghost',ghostInk,'--tm-bg',ghostStripes],
      ['inactive',inactiveInk,listFill,listStripes+triggerStripes],
      ['selected',activeInk,activeFill,listStripes+triggerStripes],
    ] as const) for(let n=0;n<=stripes;n++){
      const contrast=stripeContrast(rgb(vars[ink]),rgb(vars[backing]),n);
      if (contrast<4.5) failures.push(scope+' '+effects+' '+role+' '+n+' stripes: '+contrast.toFixed(2)+':1');
    }
  }
  assert.deepEqual(failures,[]);
});


test('Terminal default muted foreground is only a low-specificity fallback for caller-owned controls', async () => {
  const html = await render(<>
    <Button version="terminal-window" uiType="ghost" id="ordinary" htmlType="submit"
      className="text-[#abcdef]" style={{color:'#abccde'}}>Explicit</Button>
    <Button version="terminal-window" uiType="ghost" id="important" disabled
      className="text-[#123456]!">Disabled</Button>
    <Tabs version="terminal-window" defaultValue="a">
      <Tabs.List id="slotted" asChild className="text-[#abcdef]">
        <section className="text-[#aabbcc]" style={{color:'#ddeeff'}}>
          <Tabs.Trigger value="a" id="caller-active">Current</Tabs.Trigger>
          <Tabs.Trigger value="b">Available</Tabs.Trigger>
        </section>
      </Tabs.List>
    </Tabs>
  </>);
  assert.match(tag(html,'ordinary'), /^<button\b.*\btype="submit"/);
  assert.match(tag(html,'ordinary'), /color:#abccde/);
  assert.match(tag(html,'important'), /\bdisabled=""/);
  assert.match(tag(html,'slotted'), /^<section\b.*\brole="tablist"/);
  assert.match(tag(html,'slotted'), /color:#ddeeff/);
  for (const [id,explicit] of [
    ['ordinary',['text-[#abcdef]']],
    ['important',['text-[#123456]!']],
    ['slotted',['text-[#abcdef]','text-[#aabbcc]']],
  ] as const) {
    const candidates = classes(html,id);
    assert.ok(candidates.includes('[:where(&)]:text-[var(--tm-phosphor-muted-foreground)]'));
    for (const value of explicit) assert.ok(candidates.includes(value),id+' '+value);
    const css=await cssOf(candidates.filter(c=>c.startsWith('text-[')||c.startsWith('[:where(&)]:text-[')));
    assert.match(css,/:where\(&\)\s*\{\s*color: var\(--tm-phosphor-muted-foreground\);/);
    for(const value of explicit) {
      const literal=value.match(/#[a-f0-9]{6}/)![0];
      assert.ok(css.includes('color: '+literal+(value.endsWith('!')?' !important':'')+';'),css);
    }
  }
  const selected=await cssOf(classes(html,'caller-active').filter(c=>c.startsWith('data-[state=active]:text-')));
  assert.match(selected,/&\[data-state="active"\]\s*\{\s*color: var\(--tm-bg\);/);
});


test('Terminal screenshot oracle rejects invisible, wrong-color and non-CRT samples', async () => {
  const {assertTerminalTextPixels}=await import('../../../../scripts/terminal-muted-foreground-browser.mjs');
  const ink=[81,246,138], backing=[2,8,6];
  const rows=[0,1,2].map(n=>{
    const bg=backing.map(x=>Math.round(x*.8**n)), pixel=ink.map(x=>Math.round(x*.8**n));
    return {left:bg,right:bg,pixels:Array(4).fill(pixel)};
  });
  assert.ok(assertTerminalTextPixels(rows,ink,backing,2,'native model').stripeCount>0);
  const old=[13,69,32], dark=rows.map((r,n)=>({...r,pixels:Array(4).fill(old.map(x=>Math.round(x*.8**n)))}));
  assert.throws(()=>assertTerminalTextPixels(dark,old,backing,2,'old token'),/glyph paint/);
  assert.throws(()=>assertTerminalTextPixels(rows.map(r=>({...r,pixels:Array(4).fill([255,255,255])})),ink,backing,2,'unrelated paint'),/glyph paint/);
  assert.throws(()=>assertTerminalTextPixels(rows.map(r=>({...r,pixels:Array(4).fill(r.left)})),ink,backing,2,'no glyph'),/glyph paint/);
  assert.throws(()=>assertTerminalTextPixels(rows.map(r=>({...r,right:[100,100,100]})),ink,backing,2,'wrong adjacent'),/glyph paint/);
  assert.throws(()=>assertTerminalTextPixels([rows[0]],ink,backing,2,'no CRT evidence'),/scanline/);
});
