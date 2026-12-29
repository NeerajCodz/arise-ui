import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const api = await import('../system-metrics.ts').catch(error => { if (error.code === 'ERR_MODULE_NOT_FOUND') return {}; throw error; });
const rows = [{id:'tier',label:'Access tier',kind:'text',value:'02'},{id:'capacity',label:'Available capacity',kind:'ratio',value:8,max:12},{id:'readiness',label:'Readiness',kind:'progress',value:72}];

test('metric list uses exact caller values without inventing labels or completion', () => {
  assert.equal(typeof api.validateSystemMetricItems,'function');
  api.validateSystemMetricItems(rows);
  assert.deepEqual(rows.map(api.systemMetricLabel),['02','8 / 12','72%']);
  assert.equal(api.systemMetricLabel({...rows[2],value:0}),'0%');
  assert.equal(api.systemMetricLabel({...rows[2],value:100}),'100%');
  api.validateSystemMetricItems([]);
});
test('metric list rejects unknown kinds, nonfinite values, bad ranges, duplicate IDs and blank visible text', () => {
  for (const entries of [[...rows,rows[0]], [{...rows[0],id:' '}], [{...rows[0],label:' '}], [{...rows[0],value:' '}], [{...rows[0],kind:'unknown'}], [{...rows[1],max:0}], [{...rows[1],value:13}], [{...rows[1],value:-1}], [{...rows[2],value:NaN}], [{...rows[2],value:Infinity}], [{...rows[2],value:101}], [{...rows[2],value:-1}]]) assert.throws(()=>api.validateSystemMetricItems(entries),RangeError);
});
test('public metric list preserves semantic labels, readiness progress and SDK styles in the gallery', () => {
  const page = readFileSync(new URL('../../../../pages/showcases/compositions/SystemShowcase.tsx', import.meta.url),'utf8');
  const surface = readFileSync(new URL('../system-surfaces.tsx',import.meta.url),'utf8');
  const css = readFileSync(new URL('../system-surfaces.css',import.meta.url),'utf8');
  assert.match(page, /<SystemMetricList[^>]*items=\{fieldMetrics\}/);
  assert.match(surface, /<dl[\s\S]*?<dt>\{item.label\}<\/dt>[\s\S]*?<dd>\{systemMetricLabel\(item\)\}<\/dd>/);
  assert.match(surface, /aria-label=\{item.label\}[\s\S]*?value=\{item.value\}[\s\S]*?max=\{100\}/);
  assert.match(css,/\.arise-system-metric-list__meter\s*\{[\s\S]*?grid-column:\s*1 \/ -1/);
});

test('extracted metric progress preserves reduced-motion and narrow wrapping guards', () => {
  const css = readFileSync(new URL('../system-surfaces.css', import.meta.url),'utf8');
  assert.match(css,/\.arise-system-metric-list\s*\{[^}]*min-inline-size:\s*0;[^}]*overflow-wrap:\s*anywhere;/);
  assert.match(css,/\.arise-system-metric-list > div\s*\{[^}]*min-inline-size:\s*0;[^}]*overflow-wrap:\s*anywhere;/);
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\.arise-system-metric-list__progress > \*\s*\{\s*transition:\s*none;/);
});
