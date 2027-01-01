import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import circuitBoard from '../../../src/ui/config/components/circuit-board.json';
import { Switch } from '../../../src/ui/components/circuit-board/switch';

const tokens = circuitBoard.theme;
const classes = (tag:string) => (tag.match(/\bclass="([^"]*)"/)?.[1] ?? '').replaceAll('&amp;','&').split(/\s+/);
function tag(markup:string, name:string) {
  const row = markup.match(new RegExp('<'+name+'\\b[^>]*>'))?.[0];
  assert.ok(row, 'actual native '+name);
  return row;
}

function luminance(name:string):number {
  const value = tokens[name as keyof typeof tokens];
  assert.ok(value, 'known authored Circuit Board token '+name);
  const [h,ss,ll] = (value.match(/[\d.]+/g) ?? []).map(Number);
  const s=ss/100,l=ll/100,a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>{
    const k=(n+h/30)%12, channel=l-a*Math.max(-1,Math.min(k-3,9-k,1));
    return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
  }).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
}
function contrast(a:string,b:string) {
  const pair=[luminance(a),luminance(b)];
  return (Math.max(...pair)+.05)/(Math.min(...pair)+.05);
}
function paint(names:string[], property:'bg'|'border', checked:boolean) {
  const prefix='data-[state='+(checked?'checked':'unchecked')+']:';
  const candidates = names.flatMap(name => name.startsWith(prefix)
    ? [name.slice(prefix.length)] : name.includes(':') ? [] : [name]);
  const weak = property==='border' ? names.flatMap(name => {
    const row=name.match(/^\[:where\(&(?:\[data-state=(checked|unchecked)\])?\)\]:border-\[var\((--cb-[\w-]+)\)\]$/);
    return row && (!row[1] || row[1]===(checked?'checked':'unchecked')) ? [row[2]] : [];
  }) : [];
  const match = candidates.flatMap(value=>{
    const found=value.match(new RegExp('^'+property+'-\\[var\\((--cb-[\\w-]+)\\)\\]$'));
    return found?[found[1]]:[];
  });
  const statePaint=names.find(name=>name.startsWith(prefix+property+'-['))?.match(/var\((--cb-[\w-]+)\)/)?.[1];
  return statePaint ?? match[0] ?? weak[0];
}

test('Circuit switch pad and continuous edge distinguish the actual off and on track', async () => {
  const all = new Set<string>();
  for (const visualType of ['default','outline'] as const) for (const checked of [false,true]) {
    const markup=renderToStaticMarkup(<Switch visualType={visualType} checked={checked} aria-label="Signal" />);
    const root=tag(markup,'button'), pad=tag(markup,'span');
    const rootClasses=classes(root), padClasses=classes(pad);
    [...rootClasses,...padClasses].forEach(name=>all.add(name));
    assert.ok(padClasses.includes('shadow-none') && !padClasses.includes('shadow-lg'), 'flat PCB pad must not shade the continuous stock boundary');
    const stockPad=paint(padClasses,'bg',checked);
    const stockTrack=paint(rootClasses,'bg',checked);
    if (visualType==='outline') {
      assert.ok(rootClasses.includes('bg-transparent'), 'original transparent outline');
      for (const backing of ['--cb-bg','--cb-surface','--cb-soldermask']) {
        assert.ok(contrast(stockPad,backing)>=3, 'outline pad on bundled '+backing);
      }
    } else {
      const ratio=contrast(stockPad,stockTrack);
      assert.ok(ratio>=3, 'stock pad and actual '+(checked?'on':'off')+' track contrast is '+ratio.toFixed(3)+':1');
      assert.equal(stockTrack,checked?'--cb-trace-lit':'--cb-soldermask','track palette stays original');
      if(checked)assert.equal(stockPad,'--cb-bg','bright on track retains its original dark pad');
      else assert.ok(contrast(paint(rootClasses,'border',false),stockTrack)>=3,'off trace edge contrasts with actual track');
    }
    assert.ok(rootClasses.includes('border')&&rootClasses.some(name=>/(^|:)rounded-none$/.test(name)),'native square 1px board track');
  }
  for (const visualType of ['solid','tinted','soft','neutral','unstyled'] as const) for (const visualSize of ['sm','md','lg'] as const) for (const checked of [false,true]) {
    const pad=tag(renderToStaticMarkup(<Switch visualType={visualType} visualSize={visualSize} checked={checked} aria-label="Signal" />),'span');
    assert.ok(classes(pad).includes('shadow-lg') && !classes(pad).includes('shadow-none'), 'legacy visual pad shadow is unchanged');
  }
  const css=(await compile('@tailwind utilities;')).build([...all]);
  for(const check of [/border-width:\s*1px/, /border-radius:\s*0/, /border-color:\s*var\(--cb-node\)/, /background-color:\s*var\(--cb-trace-lit\)/,
    /@media \(forced-colors: active\)/, /background-color:\s*ButtonFace/, /background-color:\s*ButtonText/,
    /outline-color:\s*Highlight/, /forced-color-adjust:\s*none/]) assert.match(css,check);
});

test('Circuit native switch keeps the original form proxy, caller paint, and caller Slot button',()=>{
  const markup=renderToStaticMarkup(<form>
    <label htmlFor="circuit-stock">Signal</label>
    <Switch id="circuit-stock" name="signal" value="live" defaultChecked required effects="off"
      data-arise-switch-motion="static" className="caller-paint" style={{backgroundColor:'#112233',borderWidth:3}} />
    <Switch asChild aria-label="Caller signal"><button id="circuit-caller" type="button">Original caller</button></Switch>
  </form>);
  assert.equal([...markup.matchAll(/<button\b/g)].length,2);
  assert.equal([...markup.matchAll(/<span\b/g)].length,1,'only the stock control generates a native pad');
  const root=tag(markup,'button');
  assert.match(root,/\bid="circuit-stock"/);
  assert.match(root,/\brole="switch"/);
  assert.match(root,/\baria-checked="true"/);
  assert.match(root,/\baria-required="true"/);
  assert.match(root,/data-arise-switch-motion="static"/);
  assert.match(root,/caller-paint/);
  assert.match(root,/style="background-color:#112233;border-width:3px"/);
  assert.doesNotMatch(root,/\s(?:effects|uiType|version)=/);
  const formInput=tag(markup,'input');
  for(const attribute of [/type="checkbox"/,/name="signal"/,/value="live"/,/\bchecked=""/,/\brequired=""/]) assert.match(formInput,attribute);
  assert.match(markup,/<button[^>]*id="circuit-caller"[^>]*>Original caller<\/button>/);
});
