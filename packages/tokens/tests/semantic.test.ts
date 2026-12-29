import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { generateSemanticCssVariables, toHslColor } from '../src/index.ts';

test('semantic variables preserve raw channels and all seven states', () => {
  const vars = generateSemanticCssVariables();
  assert.deepEqual(
    Object.fromEntries(Object.entries(vars).filter(([key]) => key.startsWith('--success-'))),
    {
      '--success-base': '142 70% 50%',
      '--success-background': '142 70% 25%',
      '--success-foreground': '142 100% 95%',
      '--success-hover': '142 70% 55%',
      '--success-border': '142 70% 50%',
      '--success-ring': '142 70% 60%',
      '--success-active': '142 70% 45%',
    },
  );
  assert.equal(vars['--info-base'], '190 100% 50%');
  assert.equal(vars['--neutral-base'], '240 3.7% 50%');
});

test('semantic aliases are CSS colors and retain the shared destructive/error value', () => {
  const vars = generateSemanticCssVariables();
  assert.deepEqual(
    Object.fromEntries(Object.entries(vars).filter(([key]) => key.startsWith('--df-'))),
    {
      '--df-success': 'hsl(142 70% 50%)',
      '--df-warning': 'hsl(41 100% 55%)',
      '--df-destructive': 'hsl(0 100% 60%)',
      '--df-error': 'hsl(0 100% 60%)',
    },
  );
});

test('disabled or missing semantic colors leave earlier provider aliases untouched', () => {
  const vars = { '--df-warning': 'hsl(41 100% 55%)' };
  const colors = {
    base: '0 100% 50%', background: '0 100% 20%', foreground: '0 100% 95%',
    hover: '0 100% 55%', border: '0 100% 60%', ring: '0 100% 70%',
    active: '0 100% 45%',
  };
  Object.assign(vars, generateSemanticCssVariables({
    semantic: [
      { id: 'warning', enabled: false, colors },
      { id: 'destructive', enabled: true, colors: null },
      { id: 'success', enabled: true },
    ],
  }));
  assert.deepEqual(vars, { '--df-warning': 'hsl(41 100% 55%)' });
});

test('color normalization preserves the provider fallback and full CSS colors', () => {
  assert.equal(toHslColor(' 142 70% 50% '), 'hsl(142 70% 50%)');
  assert.equal(toHslColor(' hsl(142 70% 50%) '), 'hsl(142 70% 50%)');
  assert.equal(toHslColor(' rgb(1, 2, 3) '), 'rgb(1, 2, 3)');
  assert.equal(toHslColor(' #A1B2C3 '), '#A1B2C3');
  assert.equal(toHslColor(undefined), 'hsl(0 0% 0%)');
  assert.equal(toHslColor('', '41 100% 55%'), 'hsl(41 100% 55%)');
});

test('each semantic variable map is independent', () => {
  const first = generateSemanticCssVariables();
  first['--success-base'] = '0 0% 0%';
  assert.equal(generateSemanticCssVariables()['--success-base'], '142 70% 50%');
});

test('semantic source package resolves without the app config tree', async () => {
  const root = mkdtempSync(join(tmpdir(), 'arise-token-source-'));
  try {
    const pkg = join(root, 'packages', 'tokens');
    mkdirSync(pkg, { recursive: true });
    cpSync(new URL('../src/', import.meta.url), join(pkg, 'src'), { recursive: true });
    cpSync(new URL('../package.json', import.meta.url), join(pkg, 'package.json'));
    const isolated = await import(pathToFileURL(join(pkg, 'src/index.ts')).href);
    assert.deepEqual(isolated.generateSemanticCssVariables(), generateSemanticCssVariables());
    assert.equal(isolated.generateSemanticCssVariables()['--df-success'], 'hsl(142 70% 50%)');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
