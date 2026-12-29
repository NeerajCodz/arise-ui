import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

const helper = await import('../../components/_shared/sonner-style-props.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/sonner-style-props.ts')) return undefined;
  throw error;
});

test('handler duration/type className do not erase family containers or per-part classNames', () => {
  assert.ok(helper, 'missing merge helper');
  const family = Object.freeze({ className: 'toaster group font-mono', toastOptions: Object.freeze({
    classNames: Object.freeze({ toast: 'group toast family', description: 'family-description', actionButton: 'family-action' }),
  }) });
  const caller = Object.freeze({ className: '', toastOptions: Object.freeze({ duration: 2400, className: 'sonner-toast-loader' }), theme: 'dark' });
  assert.deepEqual(helper.mergeSonnerStyleProps(family, caller), {
    theme: 'dark', className: family.className,
    toastOptions: { duration: 2400, className: 'sonner-toast-loader', classNames: family.toastOptions.classNames },
  });
});

test('caller container classes append; explicit option/part overrides win without removing unrelated family parts', () => {
  assert.ok(helper);
  const family = { className: 'toaster group family', toastOptions: { duration: 4000, closeButton: true,
    classNames: { toast: 'family-toast', description: 'family-description', actionButton: 'family-action' } } };
  const caller = { className: 'caller', id: 'preview', toastOptions: { duration: 1234, closeButton: false,
    classNames: { toast: 'caller-toast', description: undefined, actionButton: '' } } };
  assert.deepEqual(helper.mergeSonnerStyleProps(family, caller), {
    id: 'preview', className: 'toaster group family caller',
    toastOptions: { duration: 1234, closeButton: false, classNames: {
      toast: 'caller-toast', description: 'family-description', actionButton: '',
    } },
  });
});

test('each named source invokes shared merge after its existing family defaults', () => {
  for (const family of VERSIONS) {
    const source = readFileSync(new URL(`../../components/${family}/sonner.tsx`, import.meta.url), 'utf8');
    assert.match(source, /\.\.\.mergeSonnerStyleProps\(\{[\s\S]*?className:[\s\S]*?toastOptions:[\s\S]*?classNames:[\s\S]*?\}, props\)\}/, family);
    assert.doesNotMatch(source, /\{\.\.\.props\}/, family);
  }
});
