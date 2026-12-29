import path from 'node:path';
import { lstatSync } from 'node:fs';

export function isInternalSource(root, file) {
  const relative = path.relative(root, file);
  const parts = relative.split(path.sep);
  return !path.isAbsolute(relative) && ['src', 'packages'].includes(parts[0])
    && !parts.some(part => ['..', 'node_modules', '.git'].includes(part));
}

export function declarationPathForSource(root, file) {
  if (!isInternalSource(root, file)) throw new Error('Outside SDK source roots: ' + file);
  const name = path.relative(root, file).split(path.sep).join('/');
  if (/\.d\.(?:ts|mts|cts)$|\.json$/.test(name)) return name;
  if (/\.(?:ts|tsx|js|jsx)$/.test(name)) return name.replace(/\.(?:ts|tsx|js|jsx)$/, '.d.ts');
  if (/\.(?:mts|mjs)$/.test(name)) return name.replace(/\.(?:mts|mjs)$/, '.d.mts');
  if (/\.(?:cts|cjs)$/.test(name)) return name.replace(/\.(?:cts|cjs)$/, '.d.cts');
  throw new Error('Unsupported SDK declaration input: ' + file);
}

export function declarationRelativeSpecifier(importer, target) {
  const logical = target.replace(/\.d\.(ts|mts|cts)$/, (_suffix, ext) => ({
    ts: '.js', mts: '.mjs', cts: '.cjs',
  })[ext]);
  const relative = path.posix.relative(path.posix.dirname(importer), logical);
  return relative.startsWith('.') ? relative : './' + relative;
}

export function replaceDeclarationSpecifiers(text, edits) {
  let end = text.length;
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
    if (!Number.isInteger(edit.start) || !Number.isInteger(edit.end) || edit.start < 0
        || edit.start >= edit.end || edit.end > end || typeof edit.value !== 'string') {
      throw new Error('Overlapping or invalid declaration edit');
    }
    text = text.slice(0, edit.start) + edit.value + text.slice(edit.end);
    end = edit.start;
  }
  return text;
}

export function isBarePackageSpecifier(id) {
  return typeof id === 'string'
    && /^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*(?:\/[a-zA-Z0-9._-]+)*$/.test(id)
    && !id.split('/').some(part => part === '.' || part === '..');
}

// Unlike existsSync, detect dangling symlink entries without following them.
export function pathEntryExists(file) {
  try {
    lstatSync(file);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}
