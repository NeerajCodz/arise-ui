import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createArtifactInventory, inspectSdkCandidate } from '../sdk-artifact-inspection.mjs';

const packageJson = { dependencies: { react: '^19.0.0', express: '^4.0.0' } };
const chunk = (code, imports = [], dynamicImports = [], isEntry = false) => ({
  type: 'chunk', code, imports, dynamicImports, isEntry,
  referencedFiles: [], implicitlyLoadedBefore: [],
});
const asset = source => ({ type: 'asset', source });

function bundle() {
  return {
    'index.js': chunk('import React from "react"; export const lazy = () => import("./family.js");', ['react'], ['family.js'], true),
    'family.js': chunk('export const family = "angular-corner";'),
    'styles.css': asset('@import "./nested/tokens.css"; .banner{background:url("./nested/pattern.svg")}.icon{fill:url(#clip)}.arise-system-shell{color:blue}'),
    'nested/tokens.css': asset('.token { color: red; background-image: url(data:image/svg+xml,%3Csvg%3E); }'),
    'nested/pattern.svg': asset('<svg xmlns="http://www.w3.org/2000/svg" />'),
  };
}

function withDist(t, contents, callback) {
  const root = mkdtempSync(path.join(tmpdir(), 'arise-sdk-artifacts-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = path.join(root, 'dist');
  mkdirSync(dist);
  const manifest = createArtifactInventory(contents);
  for (const [name, entry] of Object.entries(contents)) {
    const file = path.join(dist, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, entry.type === 'chunk' ? entry.code : entry.source);
  }
  writeFileSync(path.join(dist, 'sdk-candidate-artifacts.json'), JSON.stringify(manifest));
  return callback(dist);
}

test('inspects emitted ESM, dynamic local chunks, CSS and local assets, excluding declared React peers', t => {
  withDist(t, bundle(), dist => {
    assert.deepEqual(inspectSdkCandidate(dist, packageJson), {
      entry: 'index.js', chunks: 2, stylesheets: 2, files: 5,
    });
  });
});

test('fails when no build output exists', t => {
  const root = mkdtempSync(path.join(tmpdir(), 'arise-sdk-missing-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => inspectSdkCandidate(path.join(root, 'dist'), packageJson), /Missing SDK output directory/);
});

test('fails on missing lazy chunk in complete-looking artifact inventory', t => {
  const contents = bundle();
  delete contents['family.js'];
  withDist(t, contents, dist => {
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unresolved import family\.js/);
  });
});

test('rejects app-server and unknown bare module imports', async t => {
  for (const id of ['express', '@google/genai', '@/ui/private', 'react/../express']) {
    await t.test(id, sub => {
      const contents = bundle();
      contents['index.js'].imports.push(id);
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unresolved import/));
    });
  }
});

test('fails when CSS references a missing local asset', t => {
  const contents = bundle();
  delete contents['nested/pattern.svg'];
  withDist(t, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unresolved CSS reference/));
});

test('denies remote font URLs, including protocol-relative CSS imports', async t => {
  for (const css of [
    '@import url("https://fonts.googleapis.com/css2?family=Orbitron");',
    '@font-face { font-family: X; src: url(//fonts.gstatic.com/x.woff2); }',
  ]) {
    await t.test(css, sub => {
      const contents = bundle();
      contents['styles.css'].source = css;
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Remote or unsafe CSS reference/));
    });
  }
});

test('fails when a recorded output is altered or unrecorded file added', async t => {
  await t.test('altered', sub => withDist(sub, bundle(), dist => {
    writeFileSync(path.join(dist, 'family.js'), 'export const family = "default";');
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Artifact digest mismatch/);
  }));
  await t.test('extra', sub => withDist(sub, bundle(), dist => {
    writeFileSync(path.join(dist, 'extra.js'), 'export const hidden = true;');
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unrecorded artifact/);
  }));
});

test('requires real nonempty entry and stylesheet', async t => {
  await t.test('empty entry', sub => {
    const contents = bundle();
    contents['index.js'].code = '';
    withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Empty artifact index\.js/));
  });
  await t.test('missing stylesheet', sub => {
    const contents = bundle();
    delete contents['styles.css'];
    withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Missing SDK stylesheet styles\.css/));
  });
});

test('rejects recorded file replaced by a symlink without reading target', t => {
  withDist(t, bundle(), dist => {
    rmSync(path.join(dist, 'family.js'));
    symlinkSync(path.join(dist, 'index.js'), path.join(dist, 'family.js'));
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Non-regular artifact/);
  });
});

test('rejects manifest paths traversing outside dist', t => {
  withDist(t, bundle(), dist => {
    const file = path.join(dist, 'sdk-candidate-artifacts.json');
    const inventory = JSON.parse(readFileSync(file, 'utf8'));
    inventory.files[0].path = '../escape.js';
    writeFileSync(file, JSON.stringify(inventory));
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unsafe artifact path/);
  });
});

test('rejects banned server dependencies hidden in a bundled chunk', t => {
  const contents = bundle();
  contents['family.js'].moduleIds = ['/checkout/node_modules/express/lib/application.js'];
  withDist(t, contents, dist => {
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Forbidden bundled server\/build dependency express/);
  });
});

test('rejects whitespace-only required entry and stylesheet', async t => {
  for (const name of ['index.js', 'styles.css']) {
    await t.test(name, sub => {
      const contents = bundle();
      contents[name][name.endsWith('.js') ? 'code' : 'source'] = ' \n\t';
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Empty artifact/));
    });
  }
});

test('checks ESM syntax of emitted entry and lazy scripts without executing them', async t => {
  for (const name of ['index.js', 'family.js']) {
    await t.test(name, sub => {
      const contents = bundle();
      contents[name].code = 'export {';
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Invalid ESM syntax/));
    });
  }
  await t.test('no execution', sub => {
    const contents = bundle();
    contents['family.js'].code = 'throw new Error("must not execute"); export const value = 1;';
    withDist(sub, contents, dist => assert.doesNotThrow(() => inspectSdkCandidate(dist, packageJson)));
  });
});

test('requires the System selector rule in emitted stylesheet, not a comment or similarly named selector', async t => {
  for (const css of ['.unrelated{color:red}', '/* .arise-system-shell {color:red} */.other{color:blue}', '.arise-system-shell-other{color:red}', '.other{content:".arise-system-shell{color:red}"}']) {
    await t.test(css, sub => {
      const contents = bundle();
      contents['styles.css'].source = css;
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Missing System styles/));
    });
  }
});

test('rejects every explicitly excluded build or server dependency in bundled modules', async t => {
  for (const name of ['@google/genai', 'dotenv', 'express', '@tailwindcss/vite', '@vitejs/plugin-react', 'vite']) {
    await t.test(name, sub => {
      const contents = bundle();
      contents['family.js'].moduleIds = ['/checkout/node_modules/' + name + '/index.js'];
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Forbidden bundled .* dependency/));
    });
  }
});

test('rejects a Google Fonts URL retained in emitted JS', t => {
  const contents = bundle();
  contents['family.js'].code = 'export const font = "https://fonts.gstatic.com/font.woff2";';
  withDist(t, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Remote stylesheet resource/));
});

test('rejects root symlink and symlink to nested directory', async t => {
  await t.test('root', sub => withDist(sub, bundle(), dist => {
    const moved = dist + '-real';
    renameSync(dist, moved);
    symlinkSync(moved, dist, 'dir');
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /SDK output directory/);
  }));
  await t.test('nested directory', sub => withDist(sub, bundle(), dist => {
    const moved = dist + '-nested-real';
    renameSync(path.join(dist, 'nested'), moved);
    symlinkSync(moved, path.join(dist, 'nested'), 'dir');
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Non-regular artifact/);
  }));
});

test('rejects non-portable drive-qualified manifest paths', t => {
  withDist(t, bundle(), dist => {
    const file = path.join(dist, 'sdk-candidate-artifacts.json');
    const inventory = JSON.parse(readFileSync(file, 'utf8'));
    inventory.files[0].path = 'C:/escape.js';
    writeFileSync(file, JSON.stringify(inventory));
    assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unsafe artifact path/);
  });
});

test('checks CSS imports without whitespace and after comments', async t => {
  const cases = [
    ['@import"https://example.com/remote.css";', /Remote or unsafe CSS reference/],
    ['@import"./missing.css";', /Unresolved CSS reference/],
    ['@import/**/"//example.com/remote.css";', /Remote or unsafe CSS reference/],
    ['@import/**/url("./missing.css");', /Unresolved CSS reference/],
  ];
  for (const [css, expected] of cases) {
    await t.test(css, sub => {
      const contents = bundle();
      contents['styles.css'].source = css + '.arise-system-shell {color:blue}';
      withDist(sub, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), expected));
    });
  }
});

test('keeps quoted CSS strings intact and observes import/url token boundaries', t => {
  const contents = bundle();
  contents['styles.css'].source = '@import/**/"./nested/tokens.css";'
    + '/* @import "https://example.com/ignored.css"; */'
    + '.arise-system-shell{content:\'@import"https://example.com/not-an-import.css"; /* literal */\';'
    + 'background:url("./nested/pattern.svg");--custom:myurl("./missing.css")}';
  withDist(t, contents, dist => assert.doesNotThrow(() => inspectSdkCandidate(dist, packageJson)));
});


test('comment-looking quoted strings cannot hide an actual missing CSS URL', t => {
  const contents = bundle();
  contents['styles.css'].source = '.arise-system-shell{--start:"/*";background:url("./missing.svg");--end:"*/"}';
  withDist(t, contents, dist => assert.throws(() => inspectSdkCandidate(dist, packageJson), /Unresolved CSS reference/));
});
