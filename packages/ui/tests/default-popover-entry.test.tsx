import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { compile, optimize } from '@tailwindcss/node';
import { assertPopoverEntryRefClose, assertPopoverEntryTrace, dispatchPopoverEntryKey } from '../../../scripts/default-popover-entry-browser.mjs';
import { Popover, PopoverTrigger, PopoverContent, PopoverClose } from '../../../src/ui/components/default/popover';

type Specimen = React.ComponentPropsWithoutRef<typeof PopoverContent> & { effects?: string; animated?: boolean; uiType?: string; visualType?: string };
const html = (props: Specimen = {}, open = true, modal = false) => renderToString(
  <Popover open={open} modal={modal}>
    <PopoverTrigger asChild><button data-popover-caller-trigger="yes">Open native overlay</button></PopoverTrigger>
    <PopoverContent aria-label="Popover specimen" {...props}>
      {props.dangerouslySetInnerHTML ? undefined : props.asChild
        ? <article data-popover-slot="caller"><PopoverClose>Done</PopoverClose></article>
        : <PopoverClose>Done</PopoverClose>}
    </PopoverContent>
  </Popover>
);
const host = (markup: string) => markup.match(/<(\w+)\s+[^>]*role="dialog"[^>]*>/)?.[0] ?? '';
const attr = (markup: string, name: string) => markup.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"'))?.[1] ?? null;
const marker = 'data-arise-default-popover-entry';

test('ordinary native Default Popover owns one paint gate without an Effects or animation flag DOM leak', () => {
  const rendered = [
    html(),
    html({ effects: 'on', align: 'end', side: 'top', sideOffset: 9, className: 'caller-paint', style: { opacity: 0.74, transform: 'rotate(2deg)', translate: '0 2px' } }),
    html({ effects: 'off' }),
    html({ animated: false }),
  ];
  for (const markup of rendered) {
    const dialog = host(markup);
    assert.match(dialog, /^<div /);
    assert.equal(attr(dialog, 'aria-label'), 'Popover specimen');
    assert.equal(attr(markup, 'aria-haspopup'), 'dialog');
    assert.equal(attr(markup, 'aria-expanded'), 'true');
    assert.equal(attr(markup, 'aria-controls'), attr(dialog, 'id'));
    assert.equal(attr(dialog, 'effects'), null, 'existing Effects control is not a DOM attribute');
    assert.equal(attr(dialog, 'animated'), null, 'existing animation flag is not a DOM attribute');
    assert.doesNotMatch(dialog, /(?:animate-(?:in|out)|fade-(?:in|out)-0|zoom-(?:in|out)-95|slide-in-from-)/, 'no legacy undefined animation utilities');
    assert.equal((markup.match(/data-radix-popper-content-wrapper=/g) ?? []).length, 1);
    assert.match(markup, /<button type="button">Done<\/button><\/div><\/div>$/);
  }
  assert.deepEqual(rendered.map(markup => attr(host(markup), marker)), ['on', 'on', 'off', 'off']);
  const custom = host(rendered[1]);
  assert.equal(attr(custom, 'data-side'), 'top');
  assert.equal(attr(custom, 'data-align'), 'end');
  assert.match(attr(custom, 'class') ?? '', /(?:^|\s)caller-paint(?:\s|$)/);
  assert.match(attr(custom, 'style') ?? '', /opacity:0\.74;transform:rotate\(2deg\);translate:0 2px/);
  assert.match(attr(custom, 'style') ?? '', /--radix-popover-content-transform-origin:var\(--radix-popper-transform-origin\)/);
});

test('caller-owned native Popover paths retain the original single host without an owned decoration', () => {
  const slot = [html({ asChild: true }), html({ asChild: true }, true, true)];
  for (const markup of slot) {
    assert.match(host(markup), /^<article /);
    assert.equal(attr(host(markup), 'data-popover-slot'), 'caller');
    assert.equal(attr(markup, 'aria-controls'), attr(host(markup), 'id'));
    assert.equal((markup.match(/<article\b/g) ?? []).length, 1);
    assert.equal(attr(host(markup), marker), null);
  }
  const raw = html({ dangerouslySetInnerHTML: { __html: '<strong>caller raw</strong>' } });
  assert.match(raw, /<strong>caller raw<\/strong><\/div><\/div>$/);
  const retained = html({ forceMount: true }, false);
  assert.equal(attr(host(retained), 'data-state'), 'closed');
  const unstyled = [
    html({ type: 'unstyled' }),
    html({ uiType: 'unstyled' }),
    html({ visualType: 'unstyled' }),
    html({ className: 'sm:after:content-["caller"]' }),
    html({ className: '[&::after]:opacity-100' }),
    html({ style: { animationName: 'caller-owned' } }),
  ];
  for (const markup of [raw, retained, ...unstyled]) {
    assert.match(host(markup), /^<div /);
    assert.equal(attr(host(markup), marker), null);
  }
  assert.equal(host(html({}, false)), '', 'native ordinary close remains immediately unmounted in SSR');
});

test('legacy single-colon caller after selectors retain their native pseudo', async () => {
  const primary = "[&:after]:content-['guest']";
  const color = '[&:after]:bg-red-500';
  const nested = "sm:[&[data-kind]:after]:content-['guest']";
  for (const className of [primary + ' ' + color, nested]) {
    const dialog = host(html({ className }));
    assert.match(dialog, /^<div /);
    assert.equal(attr(dialog, 'aria-label'), 'Popover specimen');
    assert.equal(attr(dialog, marker), null, 'caller after pseudo must not acquire the owned entry paint');
    assert.equal((attr(dialog, 'class') ?? '').replaceAll('&amp;', '&').replaceAll('&#x27;', "'").includes(className), true);
  }
  for (const className of ["before:content-['guest']", "[&:before]:content-['guest']", "[&[data-kind=':after']]:ring-1"]) {
    assert.equal(attr(host(html({ className })), marker), 'on', 'unrelated before and attribute classes keep the stock entry');
  }
  const build = await compile('@import "tailwindcss";', {
    base: fileURLToPath(new URL('../../../', import.meta.url)),
    onDependency: () => undefined,
  });
  const result = optimize(build.build([primary, color, nested]), { minify: true }).code;
  const rules = result.match(/[^{}]+:after\{[^{}]+\}/g) ?? [];
  assert.equal(rules.filter(rule => /--tw-content:"guest";content:var\(--tw-content\)/.test(rule)).length, 2,
    'real locked CSS emits both caller-owned single-colon pseudo contents');
  assert.ok(rules.some(rule => /background-color:var\(--color-red-500\)/.test(rule)), 'native caller pseudo paint compiles');
});

test('Default Popover distinguishes host after from descendant paint and selector text', async () => {
  const ancestor = "[.popover-caller-scope_&:after]:content-['ancestor-ink']";
  const nestedAncestor = '[[data-popover-zone]_&::after]:bg-red-500';
  const escaped = String.raw`[.caller\_scope_&.item\_alpha:after]:content-['escaped-ink']`;
  const stacked = "[.popover-caller-scope_&]:after:content-['stacked-ink']";
  const child = "[&_.child:after]:content-['child-ink']";
  const hostSelectors = [
    ancestor, nestedAncestor, escaped, stacked,
    "[:where(&):after]:content-['caller']",
    "[&[title=':after']::after]:bg-red-500",
    "[&_.child:after,&:focus:after]:bg-red-500",
  ];
  const nonHostSelectors = [
    child, "[&>.child::after]:content-['child']", "[&+svg:after]:content-['sibling']",
    "[&_span]:after:content-['child']", "[&_span]:[&::after]:content-['child']",
    "*:after:content-['child']", "**:after:content-['child']",
    "[&[title='after:']]:ring-1", String.raw`[&.x\:after]:ring-1`,
    "[&:has(.child:after)]:ring-1",
  ];
  const entities: Partial<Record<string, string>> = { '&gt;': '>', '&lt;': '<', '&quot;': '"', '&#x27;': "'", '&amp;': '&' };
  for (const className of [...hostSelectors, ...nonHostSelectors]) {
    const dialog = host(html({ className }));
    assert.match(dialog, /^<div /);
    assert.equal(attr(dialog, marker), hostSelectors.includes(className) ? null : 'on', className);
    const classes = (attr(dialog, 'class') ?? '').replace(/&(gt|lt|quot|#x27|amp);/g, entity => entities[entity] ?? entity);
    assert.ok(classes.includes(className), 'unchanged caller class: ' + className);
  }
  const build = await compile('@import "tailwindcss";', {
    base: fileURLToPath(new URL('../../../', import.meta.url)),
    onDependency: () => undefined,
  });
  const result = optimize(build.build([ancestor, nestedAncestor, escaped, stacked, child]), { minify: true }).code;
  const rules: string[] = result.match(/[^{}]+:after\{[^{}]+\}/g) ?? [];
  for (const text of ['ancestor-ink', 'escaped-ink', 'stacked-ink', 'child-ink']) {
    assert.ok(rules.some(rule => rule.includes('content:var(--tw-content)') && rule.includes('--tw-content:"' + text + '"')), text);
  }
  assert.ok(rules.some(rule => /background-color:var\(--color-red-500\)/.test(rule)));
});

test('compiled Default Popover entry keeps one transparent pseudo across Effects/media and changes only its transition', async () => {
  const cssRoot = new URL('../../../src/index.css', import.meta.url);
  const build = await compile(readFileSync(cssRoot, 'utf8'), {
    base: fileURLToPath(new URL('.', cssRoot)),
    onDependency: () => undefined,
  });
  const result = optimize(build.build(['w-72']), { minify: true }).code;
  assert.match(result, /w-72/, 'positive control uses actual index compilation');
  const pseudo = /:where\(\[data-arise-default-popover-entry\]\):after\{([^}]+)\}/.exec(result);
  assert.ok(pseudo, 'an owned Popover entry paint is emitted by production CSS');
  assert.match(pseudo[1], /content:""/);
  assert.match(pseudo[1], /(?:^|;)opacity:0(?:;|$)/);
  assert.match(pseudo[1], /(?:^|;)transition:none(?:;|$)/);
  assert.match(pseudo[1], /(?:^|;)pointer-events:none(?:;|$)/);
  const gated = /@media \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)\{(:where\(\[data-arise-default-popover-entry=on\]\[data-state=open\]\):after\{[^}]+\}@starting-style\{:where\(\[data-arise-default-popover-entry=on\]\[data-state=open\]\):after\{[^}]+\}\})\}/.exec(result);
  assert.ok(gated, 'new normal native host only; reduced and forced media never activate the starting paint');
  assert.match(gated[1], /:after\{transition:opacity \.18s cubic-bezier\(\.2,\.7,\.3,1\)\}/);
  assert.match(gated[1], /@starting-style\{[^}]+\{opacity:\.7\}\}/);
  assert.doesNotMatch(gated[1], /content:|display:|visibility:|animation:|transform:|translate:/, 'media/FX may not recreate paint or modify native host geometry');
  const rules = result.match(/:where\(\[data-arise-default-popover-entry[^\{]+\{[^}]+\}/g) ?? [];
  assert.equal(rules.length, 3, 'one stable pseudo, only timing and the first starting opacity');
});

test('native Popover Enter uses actual CDP carriage-return input in gallery and installed consumers', async () => {
  const channel = 'Input.dispatchKeyEvent';
  const params = {key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13};
  const expected = [
    [channel,{type:'keyDown',...params,text:'\r',unmodifiedText:'\r'}],
    [channel,{type:'keyUp',...params}],
  ];
  for (const installed of [false,true]) {
    const packets: Array<[string, Record<string, unknown>]> = [];
    const forwarded: Array<[string, string, number]> = [];
    const send = async (command:string, event:Record<string, unknown>) => { packets.push([command,event]); };
    const api = {
      send,
      ...(installed ? {key:async (key:string, code:string, number:number) => { forwarded.push([key,code,number]); }} : {}),
    };
    await dispatchPopoverEntryKey(api,'Enter','Enter',13);
    assert.deepEqual(packets, expected, installed ? 'installed native Enter fidelity' : 'System native Enter fidelity');
    assert.deepEqual(forwarded, [], 'Enter does not use the generic textless keyboard helper');
    packets.length=0;
    await dispatchPopoverEntryKey(api,'Tab','Tab',9);
    await dispatchPopoverEntryKey(api,'Escape','Escape',27);
    if (installed) {
      assert.deepEqual(forwarded,[['Tab','Tab',9],['Escape','Escape',27]],'other keys still use the existing helper');
      assert.deepEqual(packets,[]);
    } else {
      assert.deepEqual(packets.map(([command,event])=>[command,event.type,event.key,'text' in event,'unmodifiedText' in event]),[
        [channel,'keyDown','Tab',false,false],[channel,'keyUp','Tab',false,false],
        [channel,'keyDown','Escape',false,false],[channel,'keyUp','Escape',false,false],
      ],'native Tab and Escape do not acquire a character event');
    }
  }
});

// Deliberate false receipts: a live host transition, wrong pseudo, stale
// remount, missing start, or static-effects pulse cannot pass the oracle.
test('Popover browser receipt requires one finite trusted own-pseudo entry on the same native host', () => {
  const activation = { trusted:true, detail:0 };
  const start = {name:'opacity',pseudo:'::after',trusted:true,node:5,state:'open',duration:'0.18s',shadow:'inset #22d3ee 0 0 0 1px'};
  const event = (type:string, opacity:number, elapsed=0) => ({...start,type,opacity,elapsed});
  const trace = [
    event('transitionrun',.7),
    event('transitionstart',.65),
    event('transitionend',0,.18),
  ];
  const before = {input:[],trace:[]};
  const after = {input:[activation],trace,dialog:{node:5,pseudo:{duration:'0.18s'}}};
  assert.doesNotThrow(()=>assertPopoverEntryTrace(before,after,true));
  for(const wrong of [
    {...after, input:[{...activation,trusted:false}]},
    {...after, trace:[{...trace[0],pseudo:''},...trace.slice(1)]},
    {...after, trace:[...trace.slice(0,2),{...trace[2],node:6}]},
    {...after, trace:[...trace.slice(0,2),{...trace[2],elapsed:.36}]},
    {...after, trace:trace.slice(1)},
    {...after, trace:trace.map(sample=>({...sample,opacity:0}))},
    {...after, trace:[...trace,trace[0]]},
  ]) assert.throws(()=>assertPopoverEntryTrace(before,wrong,true));
  assert.throws(()=>assertPopoverEntryTrace(before,after,false),'static case must reject an actual pulse');
  assert.doesNotThrow(()=>assertPopoverEntryTrace(before,{...after,trace:[],dialog:{node:5,pseudo:{duration:'0s'}}},false));
});

test('Popover Escape cleans the original host and tracks only an exact optional closed Radix ref binding', () => {
  // Exact native callbacks logged by both installed Chromium consumers.
  const opened={ref:{attached:'6',cleaned:'5'},dialog:{node:1,nativeRefHost:'1'}};
  const after={ref:{attached:'7',cleaned:'7'}};
  const original={node:1,host:'1',connected:false,triggerSame:true,triggerFocused:true};
  const event=(seq:number,kind:string,binding:number,state:string,expanded:string)=>({
    seq,kind,host:1,binding,connected:true,state,expanded,linked:true,focused:true,
  });
  const active=event(11,'attached',6,'open','true');
  const clean=event(12,'cleaned',6,'open','false');
  const closedAttach=event(13,'attached',7,'closed','false');
  const closedClean=event(14,'cleaned',7,'closed','false');
  const callbacks=[active,clean,closedAttach,closedClean];
  const report={original,callbacks};
  assert.doesNotThrow(()=>assertPopoverEntryRefClose(opened,after,report));
  assert.doesNotThrow(()=>assertPopoverEntryRefClose(opened,{ref:{attached:'6',cleaned:'6'}},
    {original,callbacks:[active,clean]}));

  const wrong = [
    {original,callbacks:[]},
    {original,callbacks:[active,clean,closedAttach]},
    {original,callbacks:[active,clean,closedAttach,closedAttach,closedClean]},
    {original,callbacks:[active,{...clean,seq:13},closedAttach,closedClean]},
    {original,callbacks:[active,{...clean,binding:5},closedAttach,closedClean]},
    {original,callbacks:[active,{...clean,expanded:'true'},closedAttach,closedClean]},
    {original,callbacks:[active,clean,{...closedAttach,host:2},{...closedClean,host:2}]},
    {original,callbacks:[active,clean,{...closedAttach,state:'open'},closedClean]},
    {original,callbacks:[active,clean,{...closedAttach,expanded:'true'},closedClean]},
    {original,callbacks:[active,clean,{...closedAttach,connected:false},closedClean]},
    {original,callbacks:[active,clean,{...closedAttach,linked:false},closedClean]},
    {original,callbacks:[active,clean,closedAttach,{...closedClean,binding:6}]},
    {original,callbacks:[active,clean,closedAttach,closedClean,event(15,'attached',8,'closed','false'),event(16,'cleaned',8,'closed','false')]},
    {...report,original:{...original,node:2}},
    {...report,original:{...original,host:'2'}},
    {...report,original:{...original,connected:true}},
    {...report,original:{...original,triggerSame:false}},
    {...report,original:{...original,triggerFocused:false}},
  ];
  for(const invalid of wrong) assert.throws(()=>assertPopoverEntryRefClose(opened,after,invalid));
  assert.throws(()=>assertPopoverEntryRefClose({...opened,ref:{attached:'0',cleaned:'0'}},after,report));
  assert.throws(()=>assertPopoverEntryRefClose(opened,{ref:{attached:'7',cleaned:'6'}},report));
  assert.throws(()=>assertPopoverEntryRefClose(opened,{ref:{attached:'8',cleaned:'8'}},report));
});
