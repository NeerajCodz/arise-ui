import assert from 'node:assert/strict';
import test from 'node:test';
import type { ComponentProps, ReactElement } from 'react';
import type { Toaster } from 'sonner';
import { SONNER_SOURCE_VERSIONS } from '../sonner-version';

type ToasterProps = ComponentProps<typeof Toaster>;
type Family = (props: ToasterProps) => ReactElement<ToasterProps>;

// Named family wrappers are pure React element factories (no hooks).
// Inspect exact props delivered to the underlying Toaster, not actual CSS
// computation, client subscriptions, or toast appearance.
test('all canonical family elements retain their real classNames under handler-shaped and explicit caller options', async () => {
  for (const version of SONNER_SOURCE_VERSIONS) {
    const family = (await import(`../../components/${version}/sonner.tsx`)).Toaster as Family;
    const defaults = family({}).props;
    const defaultParts = defaults.toastOptions?.classNames;
    assert.ok(defaultParts?.toast?.includes('group-[.toaster]'), version);
    assert.ok(defaultParts.description && defaultParts.actionButton && defaultParts.cancelButton, version);

    const handler = family({ className: '', toastOptions: { duration: 3000, className: 'sonner-toast-loader' } }).props;
    const classes = handler.className?.split(/\s+/) ?? [];
    assert.ok(classes.includes('group') && classes.includes('toaster'), version);
    assert.equal(handler.className, defaults.className, version);
    assert.equal(handler.toastOptions?.duration, 3000, version);
    assert.equal(handler.toastOptions?.className, 'sonner-toast-loader', version);
    assert.deepEqual(handler.toastOptions?.classNames, defaultParts, version);

    const caller = family({
      className: 'caller-container', theme: 'dark',
      toastOptions: { duration: 1200, classNames: { toast: 'caller-toast' } },
    }).props;
    assert.ok(caller.className?.endsWith(' caller-container'), version);
    assert.equal(caller.theme, 'dark', version);
    assert.equal(caller.toastOptions?.duration, 1200, version);
    assert.deepEqual(caller.toastOptions?.classNames, { ...defaultParts, toast: 'caller-toast' }, version);
  }
});

test('Honey Sonner keeps native perimeter variables and lets caller style win field by field', async()=>{
  const family=(await import('../../components/honey-comb/sonner.tsx')).Toaster as Family;
  const defaults=family({}).props;
  const expected={ '--border-radius':'0.375rem', '--normal-bg':'var(--hc-surface, var(--color-card))', '--normal-border':'var(--hc-border, var(--color-border))', '--normal-text':'var(--hc-text-primary, var(--color-foreground))' };
  assert.deepEqual(defaults.style,expected);
  assert.match(defaults.toastOptions?.classNames?.toast ?? '',/group-\[\.toaster\]:shadow-lg/);
  assert.doesNotMatch(defaults.toastOptions?.classNames?.toast ?? '',/clip-path|cyber-shape-frame/);
  const callerStyle={ '--normal-border':'#123456','--border-radius':'1rem',marginTop:7 } as ToasterProps['style'];
  const caller=family({style:callerStyle,toastOptions:{classNames:{description:'caller-description'}}}).props;
  assert.deepEqual(caller.style,{...expected,...callerStyle});
  assert.deepEqual(caller.toastOptions?.classNames,{...defaults.toastOptions?.classNames,description:'caller-description'});
});
