import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCandidateOptions, excludedSdkPackages } from './sdk-candidate-contract.mjs';

export const inventoryName = 'sdk-candidate-artifacts.json';
const digest = content => createHash('sha256').update(content).digest('hex');
const forbiddenDependencies = new Set(excludedSdkPackages);
const googleFonts = /\bfonts\.(?:googleapis|gstatic)\.com\b/i;

function bundledDependencyNames(output) {
  // Store package identities only, never absolute checkout paths or module source.
  const names = new Set();
  for (const id of output.moduleIds ?? Object.keys(output.modules ?? {})) {
    for (const match of id.replaceAll('\\', '/').matchAll(/(?:^|\/)node_modules\/((?:@[^/]+\/)?[^/]+)/g)) {
      names.add(match[1].split('?', 1)[0]);
    }
  }
  return [...names].sort();
}

// Rollup has already parsed the emitted module graph. Record its import
// metadata rather than attempting to parse minified JavaScript with regexes.
// Hashes bind those observations to the actual emitted files (not the inventory).
export function createArtifactInventory(bundle) {
  return {
    version: 1,
    files: Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b)).map(([name, output]) => {
      if (name === inventoryName) throw new Error('SDK inventory must not include itself');
      if (output.type === 'asset') {
        return { path: name, type: 'asset', sha256: digest(output.source) };
      }
      return {
        path: name,
        type: 'chunk',
        sha256: digest(output.code),
        isEntry: output.isEntry,
        imports: [...output.imports, ...output.dynamicImports],
        bundledDependencies: bundledDependencyNames(output),
        assets: [...output.referencedFiles, ...output.implicitlyLoadedBefore,
          ...(output.viteMetadata?.importedCss ?? []), ...(output.viteMetadata?.importedAssets ?? [])],
      };
    }),
  };
}

function safePath(name) {
  return typeof name === 'string' && name.length > 0 && !/[\\\0:]/.test(name)
    && !name.startsWith('/') && !name.split('/').some(part => !part || part === '.' || part === '..');
}

function walk(directory, prefix = '') {
  const files = new Map();
  for (const name of readdirSync(directory)) {
    const relative = prefix + name;
    const absolute = path.join(directory, name);
    const status = lstatSync(absolute);
    if (status.isDirectory()) {
      for (const [key, value] of walk(absolute, relative + '/')) files.set(key, value);
    } else if (status.isFile()) {
      files.set(relative, absolute);
    } else {
      throw new Error('Non-regular artifact ' + relative);
    }
  }
  return files;
}

// Escapes are also valid outside quoted strings (notably in generated Tailwind
// class selectors). Do not mistake an escaped quote for a string opening, or
// an escaped slash for a comment delimiter.
const cssEscape = String.raw`\\(?:[0-9A-Fa-f]{1,6}(?:\r\n|[ \t\r\n\f])?|[\s\S])`;
const cssString = String.raw`(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')`;
function withoutCssComments(source) {
  return source.replace(new RegExp(`(${cssEscape})|(${cssString})|/\\*[\\s\\S]*?(?:\\*/|$)`, 'g'),
    (_match, escaped, quoted) => escaped ?? quoted ?? ' ');
}

const cssUrlBody = `(?:${cssString}|[^)]*)`;
const cssUrl = String.raw`(?<![\w\-\u0080-\uFFFF])url\(\s*${cssUrlBody}\s*\)`;
function maskCssValues(uncommented) {
  // Mask whole ordinary URL tokens too; valid unquoted data URIs may contain
  // bracket/brace punctuation that is not a CSS rule delimiter.
  const masked = uncommented.replace(new RegExp(`${cssEscape}|${cssUrl}|${cssString}`, 'gi'), '~');
  if (/["']/.test(masked)) throw new Error('Unclosed SDK stylesheet string');
  return masked;
}
function maskCssStringsAndEscapes(source) {
  return maskCssValues(withoutCssComments(source));
}

const systemMarkers = {
  shell: /\.arise-system-shell\s*(?:,|\{)/g,
  frame: /\.arise-system-frame\s*(?:,|\{)/g,
  ink: /--arise-system-ink\s*:/g,
};

function countSystemMarkers(text) {
  return Object.fromEntries(Object.entries(systemMarkers).map(([name, marker]) => [name, [...text.matchAll(marker)].length]));
}

const closer = { '(': ')', '[': ']', '{': '}' };

// Scan already-masked ordinary generated CSS, balancing groups before treating
// punctuation as a rule/list/declaration boundary. We deliberately do not
// interpret nested style rules or custom-property values as qualified rules.
function findCssBoundary(text, start, end, delimiters) {
  const stack = [];
  for (let i = start; i < end; i++) {
    const character = text[i];
    if (!stack.length && delimiters.includes(character)) return i;
    if (Object.hasOwn(closer, character)) stack.push(closer[character]);
    else if (')]}'.includes(character) && stack.pop() !== character) {
      throw new Error('Unbalanced generated SDK stylesheet delimiters');
    }
  }
  if (stack.length) throw new Error('Unbalanced generated SDK stylesheet delimiters');
  return end;
}

function splitCssList(text, separator) {
  const parts = [];
  for (let start = 0; start < text.length;) {
    const boundary = findCssBoundary(text, start, text.length, separator);
    parts.push(text.slice(start, boundary).trim());
    start = boundary + 1;
  }
  return parts;
}

function countLiteralSystemRules(text) {
  const counts = { shell: 0, frame: 0, ink: 0 };
  // These at-rules admit qualified rules in their block at stylesheet level.
  // Never descend into unknown/descriptor at-rules or any ordinary rule body.
  const grouping = /^@(layer|media|supports|container|scope|document|starting-style)(?![\w-])/i;
  function visit(start, end) {
    for (let offset = start; offset < end;) {
      const open = findCssBoundary(text, offset, end, ';{');
      if (open === end) return;
      if (text[open] === ';') {
        offset = open + 1;
        continue;
      }
      const close = findCssBoundary(text, open + 1, end, '}');
      if (close === end) throw new Error('Unbalanced generated SDK stylesheet block');
      const prelude = text.slice(offset, open).trim();
      if (grouping.test(prelude)) {
        visit(open + 1, close);
      } else if (!prelude.startsWith('@')) {
        const selectors = splitCssList(prelude, ',');
        if (selectors.includes('.arise-system-shell')) {
          counts.shell++;
          // The declaration must be on the actual shell rule, not elsewhere
          // in an arbitrary value, nested block, or another selector.
          const declarations = splitCssList(text.slice(open + 1, close), ';');
          counts.ink += declarations.filter(declaration => /^--arise-system-ink\s*:\s*\S/.test(declaration)).length;
        }
        if (selectors.includes('.arise-system-frame')) counts.frame++;
      }
      offset = close + 1;
    }
  }
  visit(0, text.length);
  return counts;
}

/** Bounded structural witness, not a browser rendering assertion. */
export function assertSdkSystemStyles(source) {
  const evidence = {
    bytes: Buffer.byteLength(source),
    raw: countSystemMarkers(source),
    parsed: countLiteralSystemRules(maskCssStringsAndEscapes(source)),
  };
  if (Object.values(evidence.parsed).some(count => count === 0)) {
    throw new Error('Missing System styles in styles.css: ' + JSON.stringify(evidence));
  }
  return evidence;
}

function cssReferences(source) {
  // Ordinary generated CSS @import and url(...) tokens, not a full CSS parser.
  // Match strings last so text inside unrelated quoted values is skipped.
  const css = withoutCssComments(source);
  // Reject unterminated strings rather than treating their text as rule tokens.
  maskCssValues(css);
  const urlBody = cssUrlBody;
  const tokens = new RegExp(String.raw`${cssEscape}|@import(?![\w\-\u0080-\uFFFF])\s*(?:(?<importString>${cssString})|url\(\s*(?<importUrl>${urlBody})\s*\))|(?<![\w\-\u0080-\uFFFF])url\(\s*(?<url>${urlBody})\s*\)|${cssString}`, 'gis');
  const refs = [];
  for (const { groups: { importString, importUrl, url } } of css.matchAll(tokens)) {
    const reference = importString ?? importUrl ?? url;
    if (reference === undefined) continue;
    let value = reference.trim();
    if ((value.startsWith('"') || value.startsWith("'")) && value.endsWith(value[0])) {
      value = value.slice(1, -1);
    }
    refs.push({ value, stylesheet: importString !== undefined || importUrl !== undefined });
  }
  return refs;
}

function localCssPath(parent, reference) {
  const value = reference.value;
  if (!reference.stylesheet && (/^data:/i.test(value) || value.startsWith('#'))) return null;
  if (!value || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(value) || /[\\\0]/.test(value)) {
    throw new Error('Remote or unsafe CSS reference ' + value + ' in ' + parent);
  }
  const name = decodeURIComponent(value.split(/[?#]/, 1)[0]);
  if (!name || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(name) || /[\\\0]/.test(name)) {
    throw new Error('Remote or unsafe CSS reference ' + value + ' in ' + parent);
  }
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(parent), name));
  if (!safePath(resolved)) throw new Error('Remote or unsafe CSS reference ' + value + ' in ' + parent);
  return resolved;
}

// Structural artifact inspection only; does not execute the bundle or verify
// external-consumer rendering, declarations, dependency installation or package tarballs.
export function inspectSdkCandidate(dist, packageJson) {
  if (!existsSync(dist) || !lstatSync(dist).isDirectory()) throw new Error('Missing SDK output directory ' + dist);
  const actual = walk(dist);
  const inventoryFile = actual.get(inventoryName);
  if (!inventoryFile) throw new Error('Missing SDK artifact inventory ' + inventoryName);
  const inventory = JSON.parse(readFileSync(inventoryFile, 'utf8'));
  if (inventory.version !== 1 || !Array.isArray(inventory.files)) throw new Error('Invalid SDK artifact inventory');

  const records = new Map();
  for (const record of inventory.files) {
    if (!record || !safePath(record.path) || record.path === inventoryName) throw new Error('Unsafe artifact path ' + record?.path);
    if (records.has(record.path)) throw new Error('Duplicate artifact ' + record.path);
    if (!['chunk', 'asset'].includes(record.type) || !/^[0-9a-f]{64}$/.test(record.sha256)) {
      throw new Error('Invalid artifact record ' + record.path);
    }
    records.set(record.path, record);
  }
  for (const name of actual.keys()) {
    if (name !== inventoryName && !records.has(name)) throw new Error('Unrecorded artifact ' + name);
  }
  if (records.get('index.js')?.type !== 'chunk' || records.get('index.js').isEntry !== true) throw new Error('Missing SDK ESM entry index.js');
  if (records.get('styles.css')?.type !== 'asset') throw new Error('Missing SDK stylesheet styles.css');

  const external = createCandidateOptions(dist, packageJson).build.rollupOptions.external;
  let chunks = 0;
  let stylesheets = 0;
  for (const [name, record] of records) {
    const file = actual.get(name);
    if (!file) throw new Error('Missing artifact ' + name);
    const content = readFileSync(file);
    if (digest(content) !== record.sha256) throw new Error('Artifact digest mismatch ' + name);
    const source = content.toString('utf8');
    if (content.length === 0 || (['index.js', 'styles.css'].includes(name) && !source.trim())) {
      throw new Error('Empty artifact ' + name);
    }
    if (/\.m?js$/.test(name)) {
      // Parse this exact emitted file as ESM via stdin; never import or execute it.
      const syntax = spawnSync(process.execPath, ['--input-type=module', '--check'], {
        input: content, stdio: ['pipe', 'ignore', 'ignore'], timeout: 10_000,
        env: { ...process.env, NODE_OPTIONS: '' },
      });
      if (syntax.error || syntax.status === null) throw new Error('Could not complete ESM syntax check ' + name);
      if (syntax.status !== 0) throw new Error('Invalid ESM syntax ' + name);
      if (googleFonts.test(source)) throw new Error('Remote stylesheet resource ' + name);
    }

    if (record.type === 'chunk') {
      chunks++;
      if (!name.endsWith('.js') || !Array.isArray(record.imports) || !Array.isArray(record.assets)
          || !Array.isArray(record.bundledDependencies)
          || [...record.imports, ...record.assets, ...record.bundledDependencies].some(id => typeof id !== 'string')) {
        throw new Error('Invalid chunk record ' + name);
      }
      for (const dependency of record.bundledDependencies) {
        if (forbiddenDependencies.has(dependency)) throw new Error('Forbidden bundled server/build dependency ' + dependency + ' in ' + name);
      }
      for (const id of record.imports) {
        const relative = id.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(name), id)) : id;
        if (records.get(relative)?.type !== 'chunk' && !(safePath(id) && external(id))) throw new Error('Unresolved import ' + id + ' in ' + name);
      }
      for (const id of record.assets) {
        if (!records.has(id)) throw new Error('Missing chunk asset ' + id + ' in ' + name);
      }
    } else if (name.endsWith('.css')) {
      stylesheets++;
      for (const reference of cssReferences(source)) {
        const target = localCssPath(name, reference);
        if (target && (!records.has(target) || (reference.stylesheet && !target.endsWith('.css')))) {
          throw new Error('Unresolved CSS reference ' + reference.value + ' in ' + name);
        }
      }
      if (googleFonts.test(source)) throw new Error('Remote stylesheet resource ' + name);
      if (name === 'styles.css') assertSdkSystemStyles(source);
    }
  }
  return { entry: 'index.js', chunks, stylesheets, files: records.size };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    const root = fileURLToPath(new URL('../', import.meta.url));
    const packageJson = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    const dist = createCandidateOptions(root, packageJson).build.outDir;
    console.log('SDK artifact structure verified:', inspectSdkCandidate(dist, packageJson));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
