
import assert from 'node:assert/strict';
import test from 'node:test';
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