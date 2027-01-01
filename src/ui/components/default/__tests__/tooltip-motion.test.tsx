
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {compile} from '@tailwindcss/node';
import {renderToStaticMarkup} from 'react-dom/server';
import {Tooltip,TooltipContent,TooltipProvider,TooltipTrigger} from '../tooltip';

for (const effects of ['on','off'] as const) {
  test('native Default Tooltip consumes effects '+effects+' without changing SSR association',()=>{
    const html=renderToStaticMarkup(
      <TooltipProvider delayDuration={75}>
        <Tooltip open>
          <TooltipTrigger asChild><button type="button" data-native-trigger="">Hover or focus</button></TooltipTrigger>
          <TooltipContent {...{effects}} forceMount id="arise-tooltip-native" data-caller="" className="caller-content" style={{opacity:.65}}>
            Native explanation
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
    const trigger=html.match(/<button [^>]+data-native-trigger=""[^>]*>/)?.[0];
    const info=html.match(/<div [^>]+id="arise-tooltip-native"[^>]*>/)?.[0];
    const description=trigger?.match(/aria-describedby="([^"]+)"/)?.[1];
    assert.ok(info&&description,'native content and association are present');
    assert.ok(html.includes('id="'+description+'" role="tooltip"'));
    assert.match(info,/class="[^"]*caller-content/);
    assert.match(info,/(?:^|[" ;])opacity:0\.65(?:;|")/);
    assert.match(info,/data-caller=""/);
    assert.doesNotMatch(info,/\beffects="/);
    assert.doesNotMatch(info,/\banimate-in\b|\banimate-out\b/);
    assert.doesNotMatch(info,/data-arise-tooltip-entry-active/,'initial open is never an entry request');
    // Trigger asChild yields the original button, and this Default native Content
    // yields its original DIV/text followed by Radix's hidden description.
    // Do not wrap caller children to paint the transient pseudo.
    assert.match(html,/>Native explanation<span [^>]+role="tooltip"/);
    // Native Content asChild is deliberately not asserted here: the locked
    // duplicate Radix Slot 1.2.3 symbols already cause Children.only in main.
  });
}

const htmlEntities: Partial<Record<string,string>> = {'&gt;':'>','&lt;':'<','&quot;':'"','&#x27;':"'",'&amp;':'&'};

test('shipped Tooltip host keeps scoped caller pseudo classes and native associations', async () => {
  const classes = [
    "after:content-['caller'] after:animate-none",
    "[.tooltip-caller-scope_&:after]:content-['ancestor-ink']",
    "[[data-tooltip-zone]_&::after]:bg-red-500",
    "[&[data-tooltip-zone]::after]:content-['host-ink']",
    "[&:not([data-quiet])::after]:content-['compound-ink']",
    "[&_.child:after]:content-['child-ink']",
    "[&_span]:after:content-['stacked-child-ink']",
  ];
  for (const className of classes) {
    const html = renderToStaticMarkup(
      <TooltipProvider delayDuration={75}>
        <Tooltip open>
          <TooltipTrigger asChild><button type="button" data-native-trigger="">Read hint</button></TooltipTrigger>
          <TooltipContent forceMount id="arise-tooltip-caller" data-caller="" className={className}
            style={{ opacity: .72, transform: 'scale(1)' }}>Native hint</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
    const trigger = html.match(/<button [^>]+data-native-trigger=""[^>]*>/)?.[0];
    const info = html.match(/<div [^>]+id="arise-tooltip-caller"[^>]*>/)?.[0];
    const description = trigger?.match(/aria-describedby="([^"]+)"/)?.[1];
    assert.ok(info && description, 'original native trigger and content');
    assert.ok(html.includes('id="' + description + '" role="tooltip"'));
    const decoded = info.match(/class="([^"]+)"/)?.[1].replace(
      /&(gt|lt|quot|#x27|amp);/g, entity => htmlEntities[entity] ?? entity,
    );
    assert.ok(decoded?.includes(className), 'caller class is forwarded: ' + className);
    assert.match(info, /opacity:0\.72;transform:scale\(1\)/);
    assert.doesNotMatch(info, /\beffects="|data-arise-tooltip-entry-active/);
  }

  const css = readFileSync(new URL('../../../styles/tooltip-motion.css', import.meta.url), 'utf8');
  const compiler = await compile('@import "tailwindcss";\n' + css, {
    base: fileURLToPath(new URL('../../../../../', import.meta.url)), onDependency: () => {},
  });
  const built = compiler.build(classes.flatMap(value => value.split(/\s+/)));
  assert.match(built, /@layer theme, base, components, utilities;/);
  assert.ok(built.includes('.tooltip-caller-scope &:after'));
  assert.ok(built.includes('[data-tooltip-zone] &::after'));
  assert.ok(built.includes('&[data-tooltip-zone]::after'));
  assert.ok(built.includes('&:not([data-quiet])::after'));
  assert.ok(built.includes('& .child:after'));
  assert.match(built, /& span\s*\{\s*&::after/);
  assert.match(built, /\.after\\:animate-none\s*\{\s*&::after\s*\{[\s\S]{0,70}animation:\s*none;/);
  assert.match(built, /:where\(\[data-arise-tooltip-entry-active\][\s\S]{0,550}background:\s*linear-gradient/);
});
