import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Exact emitted module closure for the current CLI/registry/core entry graph.
// Changing the source dependency graph must update this allowlist and its tests.
const requiredOutputs = [
  'cli/src/cli.js', 'cli/src/index.js', 'cli/src/runner.js', 'cli/src/plan.js',
  'registry/src/index.js', 'registry/src/catalog.js', 'registry/src/types.js', 'registry/src/validate.js',
  'core/src/index.js', 'core/src/versions.js',
];
const requiredOutputPaths = new Set(requiredOutputs);
const requiredDirectories = new Set(requiredOutputs.flatMap((output) => {
  const segments = output.split('/');
  return segments.slice(0, -1).map((_, index) => segments.slice(0, index + 1).join('/'));
}));

// Private, provisional package/bin names only. No public export or release contract.
export function createCliCandidateManifest() {
  return {
    name: '@arise-ui/cli-preview', version: '0.0.0', private: true, type: 'module',
    description: 'Private Arise UI CLI candidate; not a published package.',
    bin: { 'arise-ui-preview': './dist/cli/src/cli.js' },
    files: ['dist'], engines: { node: '>=24.0.0' },
  };
}

function inspectOutput(directory, prefix = '') {
  if (!existsSync(directory) || !lstatSync(directory).isDirectory()) throw new Error('Missing or non-regular CLI output directory');
  const outputs = new Map();
  for (const name of readdirSync(directory)) {
    const relative = prefix + name;
    const absolute = path.join(directory, name);
    const status = lstatSync(absolute);
    if (status.isDirectory()) {
      if (!requiredDirectories.has(relative)) throw new Error('Unexpected CLI output directory ' + relative);
      for (const [key, value] of inspectOutput(absolute, relative + '/')) outputs.set(key, value);
    } else if (status.isFile()) {
      if (!requiredOutputPaths.has(relative)) throw new Error('Unexpected CLI output file ' + relative);
      const contents = readFileSync(absolute, 'utf8');
      if (!contents.trim()) throw new Error('Empty CLI output ' + relative);
      outputs.set(relative, contents);
    } else {
      throw new Error('Non-regular CLI output ' + relative);
    }
  }
  return outputs;
}

/** Stage only a manifest beside nonempty, expected compiler output. This is a
 * structural gate, not proof the files were compiled from source or execute. */
export function stageCliCandidate(directory) {
  const root = path.resolve(directory);
  if (!existsSync(root) || !lstatSync(root).isDirectory()) throw new Error('Missing or non-regular CLI candidate directory');
  const children = readdirSync(root);
  if (children.includes('package.json')) throw new Error('CLI candidate manifest already exists; use a fresh build directory');
  if (children.some(name => name !== 'dist')) throw new Error('Unexpected file in CLI candidate stage');
  const outputs = inspectOutput(path.join(root, 'dist'));
  for (const name of requiredOutputs) {
    if (!outputs.has(name)) throw new Error('Missing CLI compiler output ' + name);
  }
  if (!outputs.get('cli/src/cli.js').startsWith('#!/usr/bin/env node\n')) throw new Error('Missing Node shebang in CLI bin');
  const target = path.join(root, 'package.json');
  writeFileSync(target, JSON.stringify(createCliCandidateManifest(), null, 2) + '\n', { flag: 'wx' });
  return target;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    const stage = fileURLToPath(new URL('../build/arise-cli-preview/', import.meta.url));
    console.log('Staged private CLI candidate manifest:', stageCliCandidate(stage));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
