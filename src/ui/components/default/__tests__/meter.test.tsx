import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue, type MeterProps } from '../meter';

function markup(props: MeterProps) {
  return renderToStaticMarkup(<Meter {...props} className="caller">
    <MeterLabel>Resource reserve</MeterLabel>
    <MeterValue />
    <MeterTrack><MeterIndicator /></MeterTrack>
  </Meter>);
}

test('Meter exposes the real read-only measurement and a linked visible label', () => {
  assert.equal(Meter.Label,MeterLabel);
  assert.equal(Meter.Value,MeterValue);
  assert.equal(Meter.Track,MeterTrack);
  assert.equal(Meter.Indicator,MeterIndicator);
  const html=markup({value:68});
  assert.match(html,/<div[^>]*class="arise-meter caller"[^>]*>/);
  assert.match(html,/role="meter"/);
  assert.match(html,/aria-valuemin="0"/);assert.match(html,/aria-valuemax="100"/);
  assert.match(html,/aria-valuenow="68"/);assert.match(html,/aria-valuetext="68%"/);
  const labelId=html.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelId);
  assert.ok(html.includes('id="'+labelId+'"'));
  assert.match(html,/<span[^>]*data-slot="meter-label"[^>]*>Resource reserve<\/span>/);
  assert.match(html,/<span(?=[^>]*data-slot="meter-value")(?=[^>]*aria-hidden="true")[^>]*>68%<\/span>/);
  assert.match(html,/--meter-value:68%/);
  assert.match(html,/<div(?=[^>]*data-slot="meter-indicator")(?=[^>]*aria-hidden="true")[^>]*>/);
  assert.match(html,/width:68%/);
  assert.doesNotMatch(html,/role="progressbar"|role="slider"|tabindex="0"|<input|<button/);
});

test('Meter geometry follows finite endpoints without inventing an indeterminate measurement', () => {
  for (const value of [0,25,100]) {
    const html=markup({value});
    assert.match(html,new RegExp('aria-valuenow="'+value+'"'));
    assert.match(html,new RegExp('--meter-value:'+value+'%'));
    assert.match(html,new RegExp('width:'+value+'%'));
  }
});

test('Meter shares actual formatted measurement and distinct contextual ARIA text', () => {
  let details:unknown;
  const html=markup({value:12.5,min:-20,max:45,locale:'de-DE',format:{maximumFractionDigits:1},
    getValueLabel:(value,range)=>{ assert.equal(value,12.5);details=range;return 'Temperature '+range.formatted+' °C'; }});
  assert.deepEqual(details,{formatted:'12,5',percent:50,min:-20,max:45});
  assert.match(html,/aria-valuemin="-20"/);assert.match(html,/aria-valuemax="45"/);
  assert.match(html,/aria-valuenow="12.5"/);
  assert.match(html,/aria-valuetext="Temperature 12,5 °C"/);
  assert.match(html,/>12,5<\/span>/);
  assert.match(html,/--meter-value:50%/);assert.match(html,/width:50%/);
  const externallyNamed=renderToStaticMarkup(<Meter aria-label="Cargo" value={70}>
    <Meter.Track><Meter.Indicator /></Meter.Track>
  </Meter>);
  assert.match(externallyNamed,/aria-label="Cargo"/);
  assert.doesNotMatch(externallyNamed,/aria-labelledby=/);
});

test('Meter rejects inconsistent or nonfinite readings rather than clamping accessible and visible values differently', () => {
  const invalid:MeterProps[]=[
    {value:NaN},{value:Infinity},{value:-1},{value:101},
    {value:5,min:10,max:20},{value:3,min:0,max:2},{value:4,min:4,max:4},
    {value:0,min:2,max:-2},{value:0,min:-Infinity},{value:0,max:Infinity},
    {value:0,min:-1e308,max:1e308},
  ];
  for (const props of invalid) assert.throws(()=>markup(props),RangeError,JSON.stringify(props));
});

test('Meter skin owns a continuous cut-corner decorative track, bounded logical fill and accessible motion/color fallback',()=>{
  const css=readFileSync(new URL('../meter.css',import.meta.url),'utf8');
  const html=markup({value:68});
  assert.match(html,/arise-meter__track cyber-shape-frame/);
  assert.match(html,/arise-meter__indicator/);
  assert.match(css,/\.arise-meter__track\s*\{[^}]*--cyber-cut-tl:[^;}]+;[^}]*--cyber-cut-br:[^;}]+;/);
  assert.match(css,/\.arise-meter__indicator\s*\{[^}]*position:\s*absolute;[^}]*inset-block:\s*0;[^}]*transition:\s*width\s+\d+ms/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.arise-meter__indicator[^}]*transition:\s*none/);
  assert.match(css,/@media \(forced-colors: active\)[\s\S]*\.arise-meter__indicator[^}]*background:\s*Highlight/);
});
