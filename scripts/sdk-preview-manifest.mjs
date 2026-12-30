// Prototype for a private aggregate web package. Call only with the complete
// independently inspected emitted-runtime and declaration import closures.
// This function does not inspect files, create a tarball, or authorize release.
const blocked = new Set(['@google/genai', 'dotenv', 'express',
  '@tailwindcss/vite', '@vitejs/plugin-react', 'vite', '@types/express', '@types/express-serve-static-core']);
const peers = new Set(['react', 'react-dom']);
const initialAdditional = ['@radix-ui/react-direction'];
// Exact declaration-only pin, observed in the real 70-head emitted dependency gate.
const declarationOnlyPins = new Map([['@radix-ui/react-context', '1.1.2']]);

function packageName(specifier) {
  if (typeof specifier !== 'string' || !/^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*(?:\/[a-zA-Z0-9._-]+)*$/.test(specifier)
      || specifier.split('/').some(segment => segment === '.' || segment === '..')) return null;
  const segments = specifier.split('/');
  return segments[0].startsWith('@') ? segments.slice(0, 2).join('/') : segments[0];
}

function canonicalIntegrity(value) {
  const match = typeof value === 'string' && /^(sha256|sha384|sha512)-([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[2], 'base64');
  const length = { sha256: 32, sha384: 48, sha512: 64 }[match[1]];
  return bytes.length === length && bytes.toString('base64') === match[2];
}

function lockedVersion(lock, name) {
  const record = lock.packages?.['node_modules/' + name];
  if (!record || typeof record.version !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(record.version)
      || !canonicalIntegrity(record.integrity)
      || record.resolved !== 'https://registry.npmjs.org/' + name + '/-/' + name.split('/').at(-1) + '-' + record.version + '.tgz') {
    throw new Error('Missing locked integrity or exact registry version for ' + name);
  }
  return record.version;
}

export function createPrivateSdkPreviewManifest({
  runtimeImports, declarationImports, packageJson, lock,
  approvedAdditionalDependencies = [],
}) {
  const direct = new Set([...Object.keys(packageJson.dependencies), ...initialAdditional]);
  const declarationApprovals = new Set(approvedAdditionalDependencies);
  const dependencies = new Map();
  const refused = [];
  for (const [group, imports] of [['runtime', runtimeImports], ['declaration', declarationImports]]) {
    for (const id of imports) {
      const name = packageName(id);
      const declarationPin = declarationOnlyPins.get(name);
      const approved = name && (declarationPin ? group === 'declaration' :
        direct.has(name) || (group === 'declaration' && declarationApprovals.has(name)));
      if (!name || blocked.has(name) || !approved) { refused.push(`${group}: ${String(id).slice(0, 160)}`); continue; }
      const version = lockedVersion(lock, name);
      if (declarationPin && version !== declarationPin) throw new Error('Unexpected SDK declaration-only pin for ' + name);
      if (!peers.has(name)) dependencies.set(name, version);
    }
  }
  if (refused.length) throw new Error('Unapproved or invalid SDK imports: ' + [...new Set(refused)].sort().join('; '));
  // The Vercel React adapter imports core as a required peer. When the
  // adapter is retained, declare both exact reviewed runtime pins in the
  // standalone package instead of relying on a transitively satisfied peer.
  if (dependencies.has('@ui-sdk/react')) {
    const pin = dependencies.get('@ui-sdk/react');
    const core = lockedVersion(lock, '@ui-sdk/core');
    const adapter = lock.packages['node_modules/@ui-sdk/react'];
    if (packageJson.dependencies['@ui-sdk/react'] !== pin
        || packageJson.dependencies['@ui-sdk/core'] !== core || core !== pin
        || adapter.peerDependencies?.['@ui-sdk/core'] !== '^' + pin
        || adapter.peerDependenciesMeta?.['@ui-sdk/core']?.optional === true) {
      throw new Error('Vercel UI SDK peer requires exact matching direct runtime pins');
    }
    dependencies.set('@ui-sdk/core', core);
  }
  for (const name of peers) {
    const version = lockedVersion(lock, name);
    if (!version.startsWith('19.') || packageJson.dependencies[name] !== '^19.0.0') {
      throw new Error('Unexpected SDK peer version for ' + name);
    }
  }

  // Keep declaration output outside dist so the existing immutable bundle
  // inventory can still be verified after type generation.
  const types = './types/packages/ui/src/index.d.ts';
  const entry = './dist/index.js';
  return {
    name: '@arise-ui/sdk-preview',
    version: '0.0.0',
    private: true,
    type: 'module',
    description: 'Private Arise UI web SDK preview; not a published package.',
    main: entry,
    types,
    exports: { '.': { types, import: entry }, './styles.css': './dist/styles.css' },
    files: ['dist', 'types', 'README.md'],
    sideEffects: ['**/*.css'],
    dependencies: Object.fromEntries([...dependencies].sort(([a], [b]) => a.localeCompare(b))),
    peerDependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
  };
}
