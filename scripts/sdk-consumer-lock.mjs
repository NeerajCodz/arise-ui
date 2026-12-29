import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathEntryExists } from './sdk-declaration-contract.mjs';

const peerNames = ['react', 'react-dom'];
const fixtureRuntimeNames = [...peerNames, 'react-router-dom'];
const toolNames = ['typescript', '@types/react', '@types/react-dom', 'vite'];
const packageNamePattern = /^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*$/;
const stable = value => Array.isArray(value) ? value.map(stable)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
const equal = (a, b) => JSON.stringify(stable(a ?? {})) === JSON.stringify(stable(b ?? {}));

function parseIntegrity(integrity) {
  const match = typeof integrity === 'string' && /^(sha256|sha384|sha512)-([A-Za-z0-9+/]+={0,2})$/.exec(integrity);
  if (!match) throw new Error('Invalid strong cached package integrity');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length !== { sha256: 32, sha384: 48, sha512: 64 }[match[1]] || bytes.toString('base64') !== match[2]) {
    throw new Error('Invalid strong cached package integrity');
  }
  return { algorithm: match[1], hex: bytes.toString('hex') };
}

// Permit ordinary package-lock v3 node_modules locations, not workspace
// links, directory traversal or alias paths with a different package identity.
function nameFromLockPath(location) {
  const parts = location.split('/');
  let index = 0;
  let name;
  while (index < parts.length) {
    if (parts[index++] !== 'node_modules') throw new Error('Invalid package lock location ' + location);
    name = parts[index++];
    if (name?.startsWith('@')) name += '/' + parts[index++];
    if (!name || !packageNamePattern.test(name)) throw new Error('Invalid package lock name ' + location);
  }
  return name;
}

function registryIdentity(location, record) {
  const name = nameFromLockPath(location);
  if (!record || record.link || record.inBundle || (record.name && record.name !== name)
      || typeof record.version !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(record.version)
      || record.resolved !== 'https://registry.npmjs.org/' + name + '/-/' + name.split('/').at(-1) + '-' + record.version + '.tgz') {
    throw new Error('Unapproved registry lock record ' + location);
  }
  parseIntegrity(record.integrity);
  return { name, version: record.version, resolved: record.resolved, integrity: record.integrity };
}

function rootVersion(lock, name) {
  return registryIdentity('node_modules/' + name, lock.packages?.['node_modules/' + name]).version;
}

export function createConsumerManifest(previewManifest, filename, rootLock) {
  if (previewManifest.private !== true || previewManifest.name !== '@arise-ui/sdk-preview'
      || previewManifest.version !== '0.0.0' || filename !== 'arise-ui-sdk-preview-0.0.0.tgz') {
    throw new Error('Invalid private SDK preview identity');
  }
  return {
    name: 'arise-sdk-consumer-smoke', version: '0.0.0', private: true, type: 'module',
    dependencies: { [previewManifest.name]: 'file:./' + filename,
      ...Object.fromEntries(fixtureRuntimeNames.map(name => [name, rootVersion(rootLock, name)])) },
    devDependencies: Object.fromEntries(toolNames.map(name => [name, rootVersion(rootLock, name)])),
  };
}

function edges(record) {
  const map = new Map();
  for (const [name] of Object.entries(record.dependencies ?? {})) map.set(name, { name, optional: false });
  for (const name of Object.keys(record.optionalDependencies ?? {})) map.set(name, { name, optional: true });
  for (const name of Object.keys(record.peerDependencies ?? {})) {
    if (!map.has(name)) map.set(name, { name, optional: record.peerDependenciesMeta?.[name]?.optional === true, peer: true });
  }
  return [...map.values()];
}

// Node's hierarchical node_modules lookup over lockfile locations only.
function resolveLockPackage(packages, from, name) {
  if (!packageNamePattern.test(name)) throw new Error('Unsupported dependency name ' + name);
  let location = from;
  for (;;) {
    const candidate = (location ? location + '/' : '') + 'node_modules/' + name;
    if (Object.hasOwn(packages, candidate)) return candidate;
    if (!location) return undefined;
    const split = location.lastIndexOf('/node_modules/');
    location = split === -1 ? '' : location.slice(0, split);
  }
}

const dependencyMetadata = ['dependencies', 'optionalDependencies', 'peerDependencies', 'peerDependenciesMeta', 'os', 'cpu', 'libc'];
function packageMetadataMatches(a, b) {
  return dependencyMetadata.every(key => equal(a[key], b[key]));
}

function platformMatches(record, platform) {
  return ['os', 'cpu', 'libc'].every(key => {
    const values = record[key];
    if (values === undefined) return true;
    if (!Array.isArray(values) || values.some(value => typeof value !== 'string') || !platform[key]) {
      throw new Error('Cannot establish package platform constraint ' + key);
    }
    if (values.includes('!' + platform[key])) return false;
    const positive = values.filter(value => !value.startsWith('!'));
    return positive.length === 0 || positive.includes(platform[key]);
  });
}

// Require a separately obtained fixture lock that uses the exact approved
// root-lock artifact identities and dependency resolutions, not just matching
// package names or version ranges. The local SDK tarball is the sole exception.
export function validateConsumerLock({
  fixtureManifest, fixtureLock, rootLock, previewManifest, filename, tarballIntegrity, platform,
}) {
  if (fixtureLock.lockfileVersion !== 3 || rootLock.lockfileVersion !== 3
      || !equal(fixtureManifest, createConsumerManifest(previewManifest, filename, rootLock))) {
    throw new Error('Invalid isolated fixture lock or manifest');
  }
  const packages = fixtureLock.packages ?? {};
  const root = packages[''];
  if (!root || fixtureLock.name !== fixtureManifest.name || fixtureLock.version !== fixtureManifest.version
      || root.name !== fixtureManifest.name || root.version !== fixtureManifest.version
      || !equal(root.dependencies, fixtureManifest.dependencies) || !equal(root.devDependencies, fixtureManifest.devDependencies)
      || Object.keys(root.optionalDependencies ?? {}).length || Object.keys(root.peerDependencies ?? {}).length) {
    throw new Error('Fixture lock root does not match manifest');
  }
  const sdkLocation = 'node_modules/' + previewManifest.name;
  const sdk = packages[sdkLocation];
  if (!sdk || sdk.link || sdk.inBundle || (sdk.name && sdk.name !== previewManifest.name) || sdk.version !== previewManifest.version
      || !['file:' + filename, 'file:./' + filename].includes(sdk.resolved)
      || sdk.integrity !== tarballIntegrity || !equal(sdk.dependencies, previewManifest.dependencies)
      || !equal(sdk.peerDependencies, previewManifest.peerDependencies)
      || Object.keys(sdk.optionalDependencies ?? {}).length || Object.keys(sdk.peerDependenciesMeta ?? {}).length) {
    throw new Error('SDK tarball lock mismatch');
  }
  parseIntegrity(tarballIntegrity);

  const approved = new Map();
  for (const [location, record] of Object.entries(rootLock.packages ?? {})) {
    if (!location) continue;
    try {
      const identity = registryIdentity(location, record);
      const key = JSON.stringify(identity);
      if (!approved.has(key)) approved.set(key, []);
      approved.get(key).push(location);
    } catch {
      // A root-only unsupported record cannot authorize any fixture dependency.
    }
  }

  const observed = new Map();
  const approvedLocations = new Map();
  for (const [location, record] of Object.entries(packages)) {
    if (!location || location === sdkLocation) continue;
    const identity = registryIdentity(location, record);
    if (identity.name === previewManifest.name) throw new Error('Duplicate SDK package identity');
    if (peerNames.includes(identity.name) && location !== 'node_modules/' + identity.name) {
      throw new Error('React peer identity must be fixture-root singleton');
    }
    const matches = (approved.get(JSON.stringify(identity)) ?? [])
      .filter(key => packageMetadataMatches(record, rootLock.packages[key]));
    if (!matches.length) throw new Error('Unapproved registry lock record ' + location);
    observed.set(location, identity);
    approvedLocations.set(location, matches);
  }
  for (const [name, version] of Object.entries({ ...fixtureManifest.dependencies, ...fixtureManifest.devDependencies })) {
    const target = resolveLockPackage(packages, '', name);
    if (!target || (name !== previewManifest.name && observed.get(target)?.version !== version)) {
      throw new Error('Missing exact fixture root dependency ' + name);
    }
  }

  const reached = new Set();
  const graph = new Map();
  function visit(location) {
    if (reached.has(location)) return;
    reached.add(location);
    const record = packages[location];
    const links = [];
    for (const edge of edges(record)) {
      const target = resolveLockPackage(packages, location, edge.name);
      if (!target && edge.peer && edge.optional) continue;
      if (!target) throw new Error('Missing locked dependency ' + edge.name + ' from ' + location);
      if (location === sdkLocation) {
        if (Object.hasOwn(previewManifest.dependencies, edge.name)
            && observed.get(target)?.version !== previewManifest.dependencies[edge.name]) {
          throw new Error('SDK dependency pin mismatch ' + edge.name);
        }
        if (peerNames.includes(edge.name) && target !== 'node_modules/' + edge.name) throw new Error('React peer identity mismatch');
      } else if (!approvedLocations.get(location).some(rootLocation => {
        const candidate = resolveLockPackage(rootLock.packages, rootLocation, edge.name);
        try {
          return candidate && equal(registryIdentity(candidate, rootLock.packages[candidate]), observed.get(target));
        } catch {
          return false;
        }
      })) {
        throw new Error('Unapproved dependency resolution ' + edge.name + ' from ' + location);
      }
      links.push({ ...edge, target });
      visit(target);
    }
    graph.set(location, links);
  }
  const direct = Object.keys({ ...fixtureManifest.dependencies, ...fixtureManifest.devDependencies })
    .map(name => resolveLockPackage(packages, '', name));
  for (const target of direct) visit(target);
  if (reached.size !== Object.keys(packages).length - 1) throw new Error('Unreachable fixture lock packages');

  const cache = new Map();
  const hostVisited = new Set();
  function onHost(location, optional) {
    const record = packages[location];
    if (!platformMatches(record, platform)) {
      if (!optional) throw new Error('Required dependency incompatible with fixture host: ' + location);
      return;
    }
    if (hostVisited.has(location)) return;
    hostVisited.add(location);
    if (location !== sdkLocation) {
      const identity = observed.get(location);
      cache.set(JSON.stringify(identity), identity);
    }
    for (const edge of graph.get(location)) onHost(edge.target, edge.optional);
  }
  for (const target of direct) onHost(target, false);
  return { cacheRecords: [...cache.values()].sort((a, b) => (a.name + a.version).localeCompare(b.name + b.version)) };
}

// Construct a deterministic candidate fixture lock by retaining exact original
// package locations/metadata and resolution edges from the approved root lock.
// Do not resolve ranges, fetch metadata, invoke npm, or invent package versions.
export function projectConsumerLock({
  fixtureManifest, rootLock, previewManifest, filename, tarballIntegrity, platform,
}) {
  if (rootLock.lockfileVersion !== 3
      || !equal(fixtureManifest, createConsumerManifest(previewManifest, filename, rootLock))) {
    throw new Error('Invalid root lock or fixture manifest for projection');
  }
  parseIntegrity(tarballIntegrity);
  const source = rootLock.packages ?? {};
  const sdkLocation = 'node_modules/' + previewManifest.name;
  const projected = {
    '': {
      name: fixtureManifest.name, version: fixtureManifest.version,
      dependencies: fixtureManifest.dependencies, devDependencies: fixtureManifest.devDependencies,
    },
    [sdkLocation]: {
      version: previewManifest.version, resolved: 'file:' + filename, integrity: tarballIntegrity,
      dependencies: previewManifest.dependencies, peerDependencies: previewManifest.peerDependencies,
    },
  };
  if (Object.hasOwn(source, sdkLocation)) throw new Error('Unexpected SDK package already in root lock');

  function visit(location) {
    if (Object.hasOwn(projected, location)) return;
    const record = source[location];
    registryIdentity(location, record);
    const copy = structuredClone(record);
    // These flags describe the old app dependency context, not package
    // artifact identity. Recalculate from the isolated fixture graph below.
    for (const flag of ['dev','optional','devOptional','peer','extraneous']) delete copy[flag];
    projected[location] = copy;
    for (const edge of edges(record)) {
      // Optional peers are not installed solely because the source app had
      // them. If selected by another required path their resolution is checked.
      if (edge.peer && edge.optional) continue;
      const target = resolveLockPackage(source, location, edge.name);
      if (!target) throw new Error('Missing root-lock dependency ' + edge.name + ' from ' + location);
      visit(target);
    }
  }

  const direct = { ...fixtureManifest.dependencies, ...fixtureManifest.devDependencies, ...previewManifest.dependencies };
  for (const [name, version] of Object.entries(direct)) {
    if (name === previewManifest.name) continue;
    const location = resolveLockPackage(source, '', name);
    if (!location || registryIdentity(location, source[location]).version !== version) {
      throw new Error('Missing root-lock dependency or exact version: ' + name);
    }
    visit(location);
  }
  for (const location of Object.keys(projected)) {
    if (!location) continue;
    let ancestor = location;
    for (;;) {
      const split = ancestor.lastIndexOf('/node_modules/');
      if (split === -1) break;
      ancestor = ancestor.slice(0, split);
      if (!Object.hasOwn(projected, ancestor)) throw new Error('Orphan nested lock location ' + location);
    }
  }

  // Preserve the actual edge resolution at each retained source location.
  // Identical package/version metadata can exist at a different nested root
  // location with a different peer set. A dropped optional peer may remain
  // absent, but must never silently rebind to that other location.
  for (const [location, record] of Object.entries(projected)) {
    if (!location || location === sdkLocation) continue;
    for (const edge of edges(record)) {
      const original = resolveLockPackage(source, location, edge.name);
      const target = resolveLockPackage(projected, location, edge.name);
      if (!target && edge.peer && edge.optional) continue;
      if (!target || target !== original) throw new Error('Projected dependency rebind ' + edge.name + ' from ' + location);
    }
  }

  // A path can contain dev (1), optional (2) and/or peer (4) edges.
  // Retain every distinct path classification (at most 8 per package).
  // Npm's context flags are true only when no applicable non-flag path exists.
  const states = new Map();
  const queue = [];
  function mark(location, mask) {
    if (!location) throw new Error('Unresolved projected root dependency');
    if (!states.has(location)) states.set(location, new Set());
    if (states.get(location).has(mask)) return;
    states.get(location).add(mask);
    queue.push([location, mask]);
  }
  for (const name of Object.keys(fixtureManifest.dependencies)) mark(resolveLockPackage(projected, '', name), 0);
  for (const name of Object.keys(fixtureManifest.devDependencies)) mark(resolveLockPackage(projected, '', name), 1);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const [location, mask] = queue[cursor];
    for (const edge of edges(projected[location])) {
      const target = resolveLockPackage(projected, location, edge.name);
      if (!target && edge.peer && edge.optional) continue;
      if (!target) throw new Error('Unresolved projected dependency ' + edge.name + ' from ' + location);
      mark(target, mask | (edge.optional ? 2 : 0) | (edge.peer ? 4 : 0));
    }
  }
  for (const [location, record] of Object.entries(projected)) {
    if (!location) continue;
    const masks = [...(states.get(location) ?? [])];
    if (!masks.length) throw new Error('Unreachable projected lock package ' + location);
    if (masks.every(mask => mask & 1)) record.dev = true;
    if (masks.every(mask => mask & 2)) record.optional = true;
    if (masks.every(mask => mask & 4)) record.peer = true;
    if (!record.dev && !record.optional && masks.every(mask => mask & 3)) record.devOptional = true;
  }

  const fixtureLock = {
    name: fixtureManifest.name, version: fixtureManifest.version, lockfileVersion: 3, requires: true,
    packages: Object.fromEntries(Object.keys(projected).sort().map(key => [key, projected[key]])),
  };
  // The same independent lock validator used before actual npm ci checks the
  // projected edge identities, completeness, peers and platform closure.
  validateConsumerLock({ fixtureManifest, fixtureLock, rootLock, previewManifest, filename, tarballIntegrity, platform });
  return fixtureLock;
}

export function cacheContentPath(cache, integrity) {
  const { algorithm, hex } = parseIntegrity(integrity);
  // npm v10/v11 cacache content-addressed store. Byte presence is a
  // conservative prerequisite, not proof that npm's metadata index is complete.
  return path.join(cache, '_cacache', 'content-v2', algorithm, hex.slice(0, 2), hex.slice(2, 4), hex.slice(4));
}

function inside(root, child) {
  const relative = path.relative(root, child);
  return !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep);
}

export function assertApprovedCacheScope(cache, repo, fixture) {
  if (!pathEntryExists(cache) || !lstatSync(cache).isDirectory()) throw new Error('Missing approved disposable npm cache');
  const actual = realpathSync(cache);
  const source = realpathSync(repo);
  const consumer = realpathSync(fixture);
  if (inside(source, actual) || inside(consumer, actual) || inside(actual, source) || inside(actual, consumer)) {
    throw new Error('Approved npm cache must be outside source checkout and consumer fixture, with disjoint realpaths');
  }
  // npm may modify cache index/log files during its offline operation. Inspect
  // directory entries without following links or reading unrelated cache bytes.
  // A disposable cache must have no pre-existing aliased or special write paths.
  const pending = [actual];
  while (pending.length) {
    const directory = pending.pop();
    for (const name of readdirSync(directory)) {
      const entry = path.join(directory, name);
      const status = lstatSync(entry);
      if (status.isDirectory()) pending.push(entry);
      else if (!status.isFile() || status.nlink !== 1) throw new Error('Unsafe cache entry ' + entry);
    }
  }
  return actual;
}

export function verifyApprovedCache(cache, records) {
  if (!pathEntryExists(cache) || !lstatSync(cache).isDirectory()) throw new Error('Missing approved disposable npm cache');
  const root = realpathSync(cache);
  for (const record of records) {
    const file = cacheContentPath(root, record.integrity);
    if (!pathEntryExists(file) || !lstatSync(file).isFile() || !inside(root, realpathSync(file))) {
      throw new Error('Missing approved npm cache bytes for ' + record.name + '@' + record.version);
    }
    const { algorithm, hex } = parseIntegrity(record.integrity);
    if (createHash(algorithm).update(readFileSync(file)).digest('hex') !== hex) {
      throw new Error('Approved npm cache digest mismatch for ' + record.name + '@' + record.version);
    }
  }
  return records.length;
}

export function assertIsolatedConsumerDir(fixture, repo) {
  if (!lstatSync(fixture).isDirectory()) throw new Error('Unsafe fixture directory');
  const root = realpathSync(fixture);
  if (inside(realpathSync(repo), root)) throw new Error('Consumer fixture is inside source checkout');
  if (pathEntryExists(path.join(root, 'node_modules'))) throw new Error('Consumer fixture already has node_modules; use a fresh fixture');
  for (let ancestor = path.dirname(root);;) {
    if (pathEntryExists(path.join(ancestor, 'node_modules'))) throw new Error('Ancestor node_modules would compromise consumer isolation: ' + ancestor);
    if (path.dirname(ancestor) === ancestor) break;
    ancestor = path.dirname(ancestor);
  }
}

function rejectNestedPeers(directory, top = true) {
  if (!lstatSync(directory).isDirectory()) throw new Error('Unsafe installed node_modules directory');
  function checkPackage(name, location) {
    if (!lstatSync(location).isDirectory()) throw new Error('Unexpected linked/non-regular installed package ' + name);
    if (!top && peerNames.includes(name)) throw new Error('React peer identity must be fixture-root singleton: ' + name);
    const nested = path.join(location, 'node_modules');
    if (pathEntryExists(nested)) rejectNestedPeers(nested, false);
  }
  for (const name of readdirSync(directory)) {
    if (name.startsWith('.')) continue;
    const location = path.join(directory, name);
    if (name.startsWith('@')) {
      if (!lstatSync(location).isDirectory()) throw new Error('Unsafe installed scope ' + name);
      for (const scoped of readdirSync(location)) checkPackage(name + '/' + scoped, path.join(location, scoped));
    } else checkPackage(name, location);
  }
}

export function verifyInstalledPeers(fixture, sdkName, fixtureManifest) {
  const root = realpathSync(fixture);
  rejectNestedPeers(path.join(root, 'node_modules'));
  const host = createRequire(path.join(root, 'package.json'));
  const anchors = [sdkName, 'react-dom', 'react-router-dom'].map(name => {
    const packageFile = path.join(root, 'node_modules', name, 'package.json');
    if (!pathEntryExists(packageFile) || !lstatSync(packageFile).isFile()) throw new Error('Missing fixture peer resolution anchor ' + name);
    return createRequire(packageFile);
  });
  const client = realpathSync(host.resolve('react-dom/client'));
  const router = realpathSync(anchors[2].resolve('react-router'));
  if (![client, router].every(file => inside(path.join(root, 'node_modules'), file))) {
    throw new Error('React peer resolution anchor escaped fixture');
  }
  anchors.push(createRequire(client), createRequire(router));
  for (const peer of peerNames) {
    const directory = path.join(root, 'node_modules', peer);
    const fromHost = realpathSync(host.resolve(peer));
    const fromAnchors = anchors.map(require => realpathSync(require.resolve(peer)));
    if (!lstatSync(directory).isDirectory() || !inside(directory, fromHost)
        || fromAnchors.some(resolved => resolved !== fromHost)
        || JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8')).version !== fixtureManifest.dependencies[peer]) {
      throw new Error('React peer identity mismatch for ' + peer);
    }
  }
}
